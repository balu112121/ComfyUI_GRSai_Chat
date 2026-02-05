import { app } from "../../scripts/app.js";

app.registerExtension({
    name: "Grsai.Concurrency.ColorPicker",
    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name !== "GrsaiConcurrencyBananaNode" && nodeData.name !== "GRSaiImageStitchNode") {
            return;
        }

        const onNodeCreated = nodeType.prototype.onNodeCreated;
        
        nodeType.prototype.onNodeCreated = function () {
            const r = onNodeCreated ? onNodeCreated.apply(this, arguments) : undefined;

            // 1. 寻找需要转换颜色的 Widget
            const colorWidget = this.widgets.find((w) => w.name === "gap_color" || w.name === "gap_color_hex");
            
            if (colorWidget) {
                // 强制将类型设为自定义，防止 LiteGraph 把它当成普通文本处理
                colorWidget.type = "GrsaiColorPicker";

                // ==========================
                // 核心部分 A：绘制逻辑 (带缩进)
                // ==========================
                
                // 计算亮度，决定文字是黑是白
                function getContrastColor(hex) {
                    if (!hex || !hex.startsWith('#')) return "#FFF";
                    // 容错处理
                    try {
                        const r = parseInt(hex.substr(1, 2), 16);
                        const g = parseInt(hex.substr(3, 2), 16);
                        const b = parseInt(hex.substr(5, 2), 16);
                        const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
                        return (yiq >= 128) ? '#000000' : '#FFFFFF';
                    } catch (e) { return "#FFF"; }
                }

                colorWidget.draw = function(ctx, node, widget_width, y, widget_height) {
                    // 定义左右缩进量 (px)
                    const marginX = 15; 
                    const drawWidth = widget_width - (marginX * 2);
                    const drawHeight = widget_height - 4; // 上下稍微留点缝隙
                    const drawY = y + 2;

                    // 1. 绘制背景色块 (当前的颜色)
                    let currentColor = this.value || "#FFFFFF";
                    if (!currentColor.startsWith("#")) currentColor = "#" + currentColor;
                    
                    ctx.save();
                    
                    // 绘制圆角矩形
                    ctx.beginPath();
                    ctx.roundRect(marginX, drawY, drawWidth, drawHeight, 6); // 6px 圆角
                    ctx.fillStyle = currentColor;
                    ctx.fill();
                    
                    // 绘制边框 (增加立体感)
                    ctx.lineWidth = 1;
                    ctx.strokeStyle = "rgba(255,255,255,0.3)";
                    ctx.stroke();

                    // 2. 绘制文字 (Hex代码)
                    ctx.fillStyle = getContrastColor(currentColor);
                    ctx.font = "bold 12px monospace";
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    
                    // 文字居中显示
                    ctx.fillText(currentColor.toUpperCase(), widget_width / 2, y + widget_height / 2);
                    
                    // 3. 绘制一个小图标或指示符 (可选)
                    ctx.font = "10px Arial";
                    ctx.fillText("🎨", marginX + 15, y + widget_height / 2);

                    ctx.restore();
                };

                // ==========================
                // 核心部分 B：交互逻辑 (强制色轮)
                // ==========================
                colorWidget.mouse = function(event, pos, node) {
                    // 只响应鼠标按下，并且必须阻止事件冒泡
                    if (event.type === "mousedown") {
                        
                        // 1. 动态创建一个 input 元素
                        const picker = document.createElement("input");
                        picker.type = "color";
                        picker.value = colorWidget.value.startsWith("#") ? colorWidget.value : "#FFFFFF";
                        picker.style.display = "none"; // 不显示在页面上
                        
                        // 2. 监听选择完成
                        picker.addEventListener("input", (e) => {
                            colorWidget.value = e.target.value.toUpperCase();
                            app.graph.setDirtyCanvas(true, true); // 刷新画布
                        });

                        picker.addEventListener("change", (e) => {
                             // 某些浏览器在关闭色轮时才触发 change
                            colorWidget.value = e.target.value.toUpperCase();
                            app.graph.setDirtyCanvas(true, true);
                            picker.remove(); // 用完销毁
                        });

                        // 3. 挂载到 DOM 并点击
                        document.body.appendChild(picker);
                        
                        // 延时一点点确保 DOM 渲染，然后触发点击
                        setTimeout(() => {
                            try {
                                // 尝试打开原生色轮
                                picker.click();
                            } catch (err) {
                                // === 降级方案 ===
                                // 如果浏览器阻止了 click() (罕见)，则弹出普通的 Prompt
                                console.error("Color picker blocked, fallback to prompt");
                                const input = prompt("请输入 Hex 颜色代码:", colorWidget.value);
                                if (input && /^[0-9A-F]{6}$/i.test(input.replace("#", ""))) {
                                    colorWidget.value = input.startsWith("#") ? input : "#" + input;
                                    app.graph.setDirtyCanvas(true, true);
                                }
                                picker.remove();
                            }
                        }, 10);

                        // === 关键 ===
                        // 返回 true 告诉 ComfyUI：“这个事件我处理了，不要弹出默认输入框”
                        return true; 
                    }
                    
                    // 对于其他事件，也返回 true 以防万一
                    return true;
                };
            }
        };
    },
});
