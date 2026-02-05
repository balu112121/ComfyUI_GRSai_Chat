import { app } from "../../scripts/app.js";

app.registerExtension({
    name: "GRSai.CodeParser.Visualizer",
    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name === "GRSaiCodeParserNode") {

            // =========================================================
            // 1. 节点创建：初始化 DOM 和 隐藏控件
            // =========================================================
            const onNodeCreated = nodeType.prototype.onNodeCreated;
            nodeType.prototype.onNodeCreated = function () {
                const r = onNodeCreated ? onNodeCreated.apply(this, arguments) : undefined;

                // 彻底隐藏 manual_state 文本框
                const w = this.widgets?.find(w => w.name === "manual_state");
                if (w) { 
                    w.type = "hidden"; 
                    w.computeSize = () => [0, -4]; 
                    w.hidden = true;
                }

                // 创建悬浮的 DIV 容器
                this.div = document.createElement("div");
                this.div.className = "grsai-parser-container";
                
                // 核心样式
                this.div.style.cssText = `
                    position: absolute;
                    display: none;
                    background: #1e1e1e;
                    border: 1px solid #333;
                    border-radius: 4px;
                    overflow-y: auto;
                    box-sizing: border-box;
                    color: #ddd;
                    font-family: sans-serif;
                    z-index: 999; /* 提高层级 */
                    pointer-events: auto;
                    user-select: text;
                    transform-origin: 0 0; /* 关键：锁定变换原点为左上角 */
                `;
                
                // 阻止事件冒泡，防止操作列表时拖动了画布
                const stopProp = (e) => { e.stopPropagation(); };
                ["pointerdown", "mousedown", "mouseup", "click", "wheel"].forEach(evt => {
                    this.div.addEventListener(evt, (e) => e.stopPropagation(), { passive: false });
                });

                document.body.appendChild(this.div);

                // 节点删除时，清理 DIV
                const onRemove = this.onRemoved;
                this.onRemoved = function() {
                    if (this.div) this.div.remove();
                    if (onRemove) onRemove.apply(this, arguments);
                };

                return r;
            };

            // =========================================================
            // 2. 核心：每帧绘制 (解决漂移、位置不对)
            // =========================================================
            const onDrawForeground = nodeType.prototype.onDrawForeground;
            nodeType.prototype.onDrawForeground = function(ctx) {
                if (onDrawForeground) onDrawForeground.apply(this, arguments);
                
                if (!this.div) return;

                // 如果节点被折叠，隐藏
                if (this.flags.collapsed) {
                    this.div.style.display = "none";
                    return;
                }

                // 确保 DIV 在 DOM 树中
                if (!document.body.contains(this.div)) document.body.appendChild(this.div);

                // === 📏 布局参数配置区 ===
                const topPadding = 60;    // 顶部避让高度
                const sideMargin = 10;    // 左侧边距
                const bottomMargin = 10;  // 底部边距
                
                // 👇👇👇 宽度调整区 👇👇👇
                // 40: 列表较宽，可能遮挡部分右侧文字，但可视区域大
                // 100: 列表较窄，完全避开右侧文字
                const rightReservedWidth = 95; 

                // === 🧮 坐标计算核心逻辑 ===
                
                // 1. 获取画布缩放和偏移
                const scale = app.canvas.ds.scale;
                const offset = app.canvas.ds.offset;

                // 2. 获取 Canvas 元素在浏览器视口中的绝对位置 (解决漂移的根本!)
                const canvasRect = app.canvas.canvas.getBoundingClientRect();

                // 3. 计算节点在 Canvas 内部的屏幕坐标 (未考虑 Canvas 自身的 margin/offset)
                const nodeCanvasX = (this.pos[0] + offset[0]) * scale;
                const nodeCanvasY = (this.pos[1] + offset[1]) * scale;

                // 4. 计算 DOM 元素的最终绝对坐标 (Canvas位置 + 节点位置 + 内部偏移)
                // 加上 canvasRect.left/top 确保无论页面怎么布局，位置都死死咬住节点
                const absX = canvasRect.left + nodeCanvasX + (sideMargin * scale);
                const absY = canvasRect.top + nodeCanvasY + (topPadding * scale);

                // 5. 应用位置
                this.div.style.display = "block";
                this.div.style.left = absX + "px";
                this.div.style.top = absY + "px";
                
                // 6. 计算尺寸 (使用节点原始尺寸，不乘 scale，因为后面会 transform)
                let contentWidth = this.size[0] - sideMargin - rightReservedWidth;
                let contentHeight = this.size[1] - topPadding - bottomMargin;

                // 尺寸保护
                contentWidth = Math.max(50, contentWidth);
                contentHeight = Math.max(50, contentHeight);

                this.div.style.width = contentWidth + "px";
                this.div.style.height = contentHeight + "px";
                
                // 7. 应用缩放 (保持内容清晰度匹配画布)
                this.div.style.transform = `scale(${scale})`;
            };

            // =========================================================
            // 3. 执行逻辑：渲染列表内容 (保持不变)
            // =========================================================
            const onExecuted = nodeType.prototype.onExecuted;
            nodeType.prototype.onExecuted = function (message) {
                onExecuted?.apply(this, arguments);

                const data = message?.display_data?.[0];
                if (!data) return;

                const stateWidget = this.widgets?.find(w => w.name === "manual_state");
                if (stateWidget) { stateWidget.hidden = true; }

                const updateStateWidget = (newData) => {
                    if (stateWidget) stateWidget.value = JSON.stringify(newData);
                };
                updateStateWidget(data);

                if (!this.div) return;
                const container = this.div;
                container.innerHTML = ""; 

                // === 顶部栏 ===
                const globalBar = document.createElement("div");
                globalBar.style.cssText = "display:flex; justify-content:space-between; align-items:center; padding: 6px; background: #2d2d2d; border-bottom:1px solid #444; position:sticky; top:0; z-index:10;";
                
                const title = document.createElement("span");
                title.innerText = `📦 提取 (${data.length})`;
                title.style.fontWeight = "bold"; title.style.fontSize = "12px";
                
                const globalBtnGroup = document.createElement("div");
                globalBtnGroup.style.display = "flex"; globalBtnGroup.style.gap = "5px";

                const createBtn = (text, title, color, onClick) => {
                    const btn = document.createElement("button");
                    btn.innerHTML = text; btn.title = title;
                    btn.style.cssText = `border:none; background:${color}; color:#fff; border-radius:3px; cursor:pointer; font-size:10px; padding:2px 6px;`;
                    btn.onclick = onClick; return btn;
                };

                let allOutputOn = data.every(i => i.output !== false);
                globalBtnGroup.appendChild(createBtn(allOutputOn ? "🔴" : "🟢", "输出开关", "#555", (e) => {
                    e.stopPropagation(); allOutputOn = !allOutputOn;
                    data.forEach(item => item.output = allOutputOn);
                    updateStateWidget(data); this.onExecuted({ display_data: [data] }); 
                }));

                let allLocked = data.every(i => i.locked === true);
                globalBtnGroup.appendChild(createBtn(allLocked ? "🔓" : "🔒", "锁定开关", "#555", (e) => {
                    e.stopPropagation(); allLocked = !allLocked;
                    data.forEach(item => item.locked = allLocked);
                    updateStateWidget(data); this.onExecuted({ display_data: [data] }); 
                }));

                globalBar.appendChild(title); globalBar.appendChild(globalBtnGroup);
                container.appendChild(globalBar);

                // === 列表区域 ===
                const listDiv = document.createElement("div");
                listDiv.style.paddingBottom = "5px"; 
                container.appendChild(listDiv);

                if (data.length === 0) {
                    listDiv.innerHTML = "<div style='padding:20px; color:#777; text-align:center; font-size:12px;'>等待输入...</div>";
                }

                data.forEach((item, idx) => {
                    if (item.output === undefined) item.output = true;
                    if (item.locked === undefined) item.locked = false;
                    
                    const row = document.createElement("div");
                    const isDataPack = item.type === "datapack";
                    const baseBg = isDataPack ? "#e6fffa" : "#fff"; 
                    
                    row.style.cssText = `margin: 8px 5px; border: 1px solid #444; border-radius: 4px; background-color: #222; overflow: hidden;`;

                    // Header
                    const toolbar = document.createElement("div");
                    toolbar.style.cssText = `display: flex; justify-content: space-between; align-items: center; padding: 4px 6px; background: #333; border-bottom: 1px solid #444; cursor: pointer; user-select: none;`;

                    const labelDiv = document.createElement("div");
                    labelDiv.style.fontSize = "11px"; labelDiv.style.color = "#aaa"; labelDiv.style.display = "flex"; labelDiv.style.alignItems = "center"; labelDiv.style.gap = "5px";
                    const arrowIcon = document.createElement("span"); arrowIcon.innerText = "▼"; arrowIcon.style.fontSize = "10px";
                    const idxLabel = isDataPack ? `ID:${item.index}` : `S:${item.seq_id}`;
                    labelDiv.innerHTML = `<span>${arrowIcon.innerText}</span> <span>${idxLabel}</span>`;

                    const btnGroup = document.createElement("div");
                    btnGroup.style.display = "flex"; btnGroup.style.gap = "4px";
                    const btnStyle = "border:none; border-radius:3px; padding:2px 5px; font-size:10px; cursor:pointer;";

                    const btnCopy = document.createElement("button");
                    btnCopy.innerText = "📋"; btnCopy.style.cssText = btnStyle + "background: #444; color: #fff;";
                    btnCopy.onclick = (e) => {
                        e.stopPropagation();
                        navigator.clipboard.writeText(item.content).then(() => { btnCopy.innerText = "✅"; setTimeout(() => btnCopy.innerText = "📋", 1000); });
                    };

                    const btnUpdate = document.createElement("button");
                    if (!item.locked) {
                        btnUpdate.innerText = "🔄"; btnUpdate.style.cssText = btnStyle + "background: #555; color: #888;"; btnUpdate.disabled = true;
                    } else {
                        if (item.cache && item.cache !== "") {
                            if (item.new_in_cache === true) {
                                btnUpdate.innerText = "🆙"; btnUpdate.style.cssText = btnStyle + "background: #2f855a; color: #fff;"; btnUpdate.title = "发现新内容(点击更新)";
                            } else {
                                btnUpdate.innerText = "↩️"; btnUpdate.style.cssText = btnStyle + "background: #fff; color: #000;"; btnUpdate.title = "撤销更新";
                            }
                            btnUpdate.onclick = (e) => {
                                e.stopPropagation(); 
                                const temp = item.content; item.content = item.cache; item.cache = temp;
                                item.new_in_cache = !item.new_in_cache;
                                updateStateWidget(data); this.onExecuted({ display_data: [data] });
                            };
                        } else {
                            btnUpdate.innerText = "🔄"; btnUpdate.style.cssText = btnStyle + "background: #555; color: #888;"; btnUpdate.disabled = true;
                        }
                    }

                    const btnLock = document.createElement("button");
                    btnLock.innerText = item.locked ? "🔒" : "🔓";
                    btnLock.style.cssText = btnStyle + `background: ${item.locked ? "#c53030" : "#2f855a"}; color: #fff; min-width:24px;`;
                    btnLock.onclick = (e) => {
                        e.stopPropagation(); item.locked = !item.locked; updateStateWidget(data); this.onExecuted({ display_data: [data] });
                    };

                    const btnOutput = document.createElement("button");
                    btnOutput.innerText = item.output ? "🟢" : "🔴";
                    btnOutput.style.cssText = btnStyle + `background: transparent; border: 1px solid ${item.output ? "#2f855a" : "#c53030"}; color: ${item.output ? "#48bb78" : "#fc8181"}; min-width:24px;`;
                    btnOutput.onclick = (e) => {
                        e.stopPropagation(); item.output = !item.output; updateStateWidget(data); this.onExecuted({ display_data: [data] });
                    };

                    btnGroup.append(btnCopy, btnUpdate, btnLock, btnOutput);
                    toolbar.append(labelDiv, btnGroup);

                    const contentDiv = document.createElement("div");
                    contentDiv.style.cssText = `padding: 8px; background-color: ${baseBg}; color: #000; font-family: monospace; font-size: 12px; white-space: pre-wrap; outline: none; border-top: 1px solid #ccc; min-height: 40px; display: block;`;
                    contentDiv.contentEditable = "true";
                    contentDiv.innerText = item.content;
                    if (item.locked) contentDiv.style.backgroundColor = "#fff5f5";

                    contentDiv.onclick = (e) => e.stopPropagation();
                    contentDiv.oninput = () => { item.content = contentDiv.innerText; updateStateWidget(data); };

                    toolbar.onclick = () => {
                        const isHidden = contentDiv.style.display === "none";
                        contentDiv.style.display = isHidden ? "block" : "none";
                    };

                    row.appendChild(toolbar); row.appendChild(contentDiv); listDiv.appendChild(row);
                });
            };
        }
    }
});