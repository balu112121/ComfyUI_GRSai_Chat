import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

// 注入增强版 CSS 样式 (V6 - 切片删除增强版)
const style = document.createElement("style");
style.textContent = `
    .grsai-slicer-container {
        display: flex; flex-direction: column; background: #151515;
        width: 100%; height: 100%; overflow: hidden;
        font-family: 'Segoe UI', sans-serif; border-top: 2px solid #333;
        box-sizing: border-box; user-select: none;
    }
    
    .grsai-toolbar-row {
        display: flex; gap: 6px; align-items: center;
        padding: 4px 8px; background: #222; border-bottom: 1px solid #333;
        flex-shrink: 0; min-height: 36px;
    }
    
    .grsai-btn {
        background: #353535; color: #ddd; border: 1px solid #555;
        padding: 4px 10px; cursor: pointer; border-radius: 4px; font-size: 12px;
        transition: all 0.1s; display: flex; align-items: center; justify-content: center;
        min-width: 24px; white-space: nowrap;
    }
    .grsai-btn:hover { background: #444; border-color: #777; color: #fff; }
    
    /* 激活状态 (绿色) */
    .grsai-btn.active { background: #2e8b32; border-color: #4caf50; color: white; box-shadow: inset 0 1px 3px rgba(0,0,0,0.3); }
    
    /* 危险/删除/橡皮擦状态 (红色) */
    .grsai-btn.active-danger { background: #c62828 !important; border-color: #ef5350 !important; color: white; }
    
    .grsai-color-wrap { display: flex; align-items: center; gap: 4px; padding-right: 8px; border-right: 1px solid #444; }
    .grsai-color-picker-btn { 
        width: 24px; height: 24px; border-radius: 4px; border: 1px solid #666; 
        padding: 0; overflow: hidden; cursor: pointer; position: relative;
    }
    .grsai-color-picker-input { 
        position: absolute; width: 150%; height: 150%; top: -10px; left: -10px; 
        cursor: pointer; opacity: 0; 
    }
    
    .grsai-palette-block {
        width: 18px; height: 18px; border-radius: 3px; border: 1px solid #555; cursor: pointer;
    }
    .grsai-palette-block:hover { border-color: #fff; transform: scale(1.1); }
    
    .grsai-slider { width: 60px; height: 6px; border-radius: 3px; appearance: none; background: #444; }
    .grsai-slider::-webkit-slider-thumb { appearance: none; width: 12px; height: 12px; border-radius: 50%; background: #ccc; cursor: pointer; }
    
    .grsai-canvas-wrapper {
        position: relative; flex-grow: 1; width: 100%; height: 100%;
        background: #0a0a0a; overflow: hidden; cursor: default;
    }
    .grsai-layer {
        position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none;
    }
    .grsai-bg-img { object-fit: fill; z-index: 1; }
    .grsai-draw-canvas { z-index: 5; pointer-events: auto; }
    .grsai-slice-layer { z-index: 10; pointer-events: none; }
    
    /* 切线样式 */
    .grsai-slice-line {
        position: absolute; left: 0; width: 100%; height: 2px;
        background-color: rgba(255, 50, 50, 0.9); z-index: 20;
        box-shadow: 0 1px 4px rgba(0,0,0,0.8); pointer-events: auto;
        /* cursor 由 JS 动态控制 */
    }
    .grsai-slice-line:hover { background-color: #ffeb3b; height: 4px; }
    .grsai-slice-label {
        position: absolute; right: 0; top: -14px; background: rgba(255, 50, 50, 0.9);
        color: white; font-size: 10px; padding: 1px 4px; border-radius: 3px 0 0 3px;
    }
`;
document.head.appendChild(style);

app.registerExtension({
    name: "GRSai.InteractiveSlicerV6",
    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name === "GRSaiCustomLayoutNode") {
            const onNodeCreated = nodeType.prototype.onNodeCreated;
            nodeType.prototype.onNodeCreated = function () {
                const r = onNodeCreated ? onNodeCreated.apply(this, arguments) : undefined;
                
                const widgetsToHide = ["图像", "切片数据", "drawing_data"];
                widgetsToHide.forEach(n => {
                    const w = this.widgets.find(x => x.name === n);
                    if (w) { w.hidden = true; w.computeSize = () => [0, -4]; }
                });

                this.state = {
                    mode: "none", // none, slice, slice_delete, rect, circle, brush, eraser
                    color: "#000000",
                    palette: ["#000000", "#FFFFFF", "#808080"],
                    brushSize: 10,
                    slices: [],
                    drawHistory: [],
                    isDragging: false,
                    startPos: {x:0, y:0},
                    dragIndex: -1 
                };

                this.addCustomWidget({ 
                    name: "DOM_HOLDER", type: "DOM_HOLDER", 
                    computeSize: () => [400, 400], draw: () => {} 
                });
                
                this.domElement = document.createElement("div");
                this.domElement.className = "grsai-slicer-container";
                
                this.buildUI();
                document.body.appendChild(this.domElement);
                this.domElement.style.display = "none";
                
                const onRemoved = this.onRemoved;
                this.onRemoved = () => {
                    if (this.domElement) this.domElement.remove();
                    if (onRemoved) onRemoved.apply(this, arguments);
                };

                setTimeout(() => {
                    const imgWidget = this.widgets.find(w => w.name === "图像");
                    if (imgWidget && imgWidget.value) this.loadImage(imgWidget.value);
                }, 200);
                
                return r;
            };

            nodeType.prototype.getTopOffset = function() {
                const holder = this.widgets.find(w => w.name === "DOM_HOLDER");
                if (holder && holder.last_y) return holder.last_y + 80; 
                return 200;
            };

            const onDrawForeground = nodeType.prototype.onDrawForeground;
            nodeType.prototype.onDrawForeground = function(ctx) {
                if (onDrawForeground) onDrawForeground.apply(this, arguments);
                if (this.flags.collapsed) { this.domElement.style.display = "none"; return; }

                const scale = app.canvas.ds.scale;
                const offset = app.canvas.ds.offset;
                const topOffset = this.getTopOffset();
                const absX = (this.pos[0] + offset[0]) * scale;
                const absY = (this.pos[1] + offset[1]) * scale + (topOffset * scale);
                const w = this.size[0];
                const h = this.size[1] - topOffset;

                if (h > 10) {
                    this.domElement.style.display = "flex";
                    this.domElement.style.left = absX + "px";
                    this.domElement.style.top = absY + "px";
                    this.domElement.style.width = w + "px";
                    this.domElement.style.height = h + "px";
                    this.domElement.style.transformOrigin = "0 0";
                    this.domElement.style.transform = `scale(${scale})`;
                    this.domElement.style.zIndex = 100;
                    this.domElement.style.position = "absolute";
                }
            };
            
             const onResize = nodeType.prototype.onResize;
            nodeType.prototype.onResize = function(size) {
                if (onResize) onResize.apply(this, arguments);
                if (this.imgEl && this.imgEl.naturalWidth > 0) {
                    const ratio = this.imgEl.naturalHeight / this.imgEl.naturalWidth;
                    const topOffset = this.getTopOffset();
                    const targetTotalHeight = (size[0] * ratio) + topOffset;
                    if (Math.abs(size[1] - targetTotalHeight) > 2) this.setSize([size[0], targetTotalHeight]);
                }
            };

            nodeType.prototype.buildUI = function() {
                const row1 = document.createElement("div");
                row1.className = "grsai-toolbar-row";
                
                const uploadBtn = this.createBtn("📂 上传图片", () => this.handleUpload());
                const clearAllBtn = this.createBtn("🗑️ 全清", () => {
                     if(confirm("清除所有切片和绘图？")) {
                         this.state.slices = []; 
                         this.state.drawHistory = []; 
                         this.renderCanvas(); 
                         this.renderSlices();
                         this.syncBackend();
                     }
                });
                
                this.infoSpan = document.createElement("span");
                this.infoSpan.style.marginLeft = "auto";
                this.infoSpan.style.fontSize = "11px"; this.infoSpan.style.color = "#888";
                
                row1.append(uploadBtn, clearAllBtn, this.infoSpan);

                const row2 = document.createElement("div");
                row2.className = "grsai-toolbar-row";
                
                const colorWrap = document.createElement("div");
                colorWrap.className = "grsai-color-wrap";
                
                const colorBtn = document.createElement("div");
                colorBtn.className = "grsai-color-picker-btn";
                colorBtn.style.backgroundColor = this.state.color;
                
                const colorInput = document.createElement("input");
                colorInput.type = "color";
                colorInput.className = "grsai-color-picker-input";
                colorInput.value = this.state.color;
                colorInput.oninput = (e) => this.updateColor(e.target.value);
                
                colorBtn.appendChild(colorInput);
                colorWrap.appendChild(colorBtn);
                
                this.paletteDivs = [];
                this.state.palette.forEach(c => {
                    const div = document.createElement("div");
                    div.className = "grsai-palette-block";
                    div.style.backgroundColor = c;
                    div.onclick = () => this.updateColor(c);
                    colorWrap.appendChild(div);
                    this.paletteDivs.push(div);
                });
                
                this.btns = {}; 

                const shapeBtn = this.createBtn("⬜ 矩形", () => this.toggleShapeMode());
                this.btns.shape = shapeBtn;

                const brushBtn = this.createBtn("🖌️ 画笔", () => this.toggleBrushMode());
                this.btns.brush = brushBtn;

                const slider = document.createElement("input");
                slider.type = "range"; slider.min = 2; slider.max = 50; slider.value = 10;
                slider.className = "grsai-slider";
                slider.title = "工具大小";
                slider.oninput = (e) => { this.state.brushSize = parseInt(e.target.value); };

                // === 修改：切片按钮调用新的切换逻辑 ===
                const sliceBtn = this.createBtn("✂️ 切片", () => this.toggleSliceMode());
                sliceBtn.style.marginLeft = "auto";
                this.btns.slice = sliceBtn;

                row2.append(colorWrap, shapeBtn, brushBtn, slider, sliceBtn);

                this.wrapper = document.createElement("div");
                this.wrapper.className = "grsai-canvas-wrapper";
                
                this.imgEl = document.createElement("img");
                this.imgEl.className = "grsai-layer grsai-bg-img";
                
                this.canvas = document.createElement("canvas");
                this.canvas.className = "grsai-layer grsai-draw-canvas";
                
                this.sliceLayer = document.createElement("div");
                this.sliceLayer.className = "grsai-layer grsai-slice-layer";

                this.wrapper.append(this.imgEl, this.canvas, this.sliceLayer);

                this.bindEvents();

                this.domElement.append(row1, row2, this.wrapper);
                this.updateToolbarState();
            };

            nodeType.prototype.createBtn = function(text, onClick) {
                const btn = document.createElement("div");
                btn.className = "grsai-btn";
                btn.textContent = text;
                btn.onclick = onClick;
                return btn;
            };

            nodeType.prototype.updateColor = function(color) {
                this.state.color = color;
                const input = this.domElement.querySelector(".grsai-color-picker-input");
                const btn = this.domElement.querySelector(".grsai-color-picker-btn");
                if (input) input.value = color;
                if (btn) btn.style.backgroundColor = color;
                
                if (!this.state.palette.includes(color)) {
                    this.state.palette.pop();
                    this.state.palette.unshift(color);
                    this.paletteDivs.forEach((div, i) => {
                        div.style.backgroundColor = this.state.palette[i];
                        div.onclick = () => this.updateColor(this.state.palette[i]);
                    });
                }
            };

            nodeType.prototype.toggleMode = function(targetMode) {
                if (this.state.mode === targetMode) {
                    this.state.mode = 'none'; 
                } else {
                    this.state.mode = targetMode;
                }
                this.updateToolbarState();
            };

            nodeType.prototype.toggleShapeMode = function() {
                if (this.state.mode === 'rect') {
                    this.state.mode = 'circle';
                } else if (this.state.mode === 'circle') {
                    this.state.mode = 'none';
                } else {
                    this.state.mode = 'rect';
                }
                this.updateToolbarState();
            };

            nodeType.prototype.toggleBrushMode = function() {
                if (this.state.mode === 'brush') {
                    this.state.mode = 'eraser'; 
                } else if (this.state.mode === 'eraser') {
                    this.state.mode = 'none';   
                } else {
                    this.state.mode = 'brush'; 
                }
                this.updateToolbarState();
            };

            // === 新增：切片三态切换 (添加 -> 删除 -> 关闭) ===
            nodeType.prototype.toggleSliceMode = function() {
                if (this.state.mode === 'slice') {
                    this.state.mode = 'slice_delete'; // 切换到删除模式
                } else if (this.state.mode === 'slice_delete') {
                    this.state.mode = 'none'; // 关闭
                } else {
                    this.state.mode = 'slice'; // 切换到添加模式
                }
                this.updateToolbarState();
            };

            nodeType.prototype.updateToolbarState = function() {
                // 重置所有按钮状态
                Object.values(this.btns).forEach(b => {
                    b.classList.remove("active");
                    b.classList.remove("active-danger");
                });
                this.wrapper.style.cursor = "default";
                this.sliceLayer.style.pointerEvents = "none"; 
                this.canvas.style.pointerEvents = "none";
                
                this.btns.shape.textContent = '⬜ 矩形';
                this.btns.brush.textContent = '🖌️ 画笔';
                this.btns.slice.textContent = '✂️ 切片';

                const m = this.state.mode;
                
                // === 处理切片模式的 UI ===
                if (m === 'slice') {
                    this.btns.slice.classList.add("active");
                    this.sliceLayer.style.pointerEvents = "auto"; 
                    this.wrapper.style.cursor = "row-resize";
                    
                    // 恢复切线的鼠标样式为调整大小
                    const lines = this.sliceLayer.querySelectorAll('.grsai-slice-line');
                    lines.forEach(l => l.style.cursor = "row-resize");

                } else if (m === 'slice_delete') {
                    // 删除模式：红色高亮 + 文字变更
                    this.btns.slice.classList.add("active");
                    this.btns.slice.classList.add("active-danger");
                    this.btns.slice.textContent = '❌ 删切';
                    this.sliceLayer.style.pointerEvents = "auto"; 
                    // 删除模式下光标
                    this.wrapper.style.cursor = "default"; 
                    
                    // 更改切线的鼠标样式为"禁止/点击"
                    const lines = this.sliceLayer.querySelectorAll('.grsai-slice-line');
                    lines.forEach(l => l.style.cursor = "pointer");
                } 
                
                // === 处理其他模式 ===
                else if (m === 'rect') {
                    this.btns.shape.classList.add("active");
                    this.btns.shape.textContent = '⬜ 矩形';
                    this.canvas.style.pointerEvents = "auto";
                    this.wrapper.style.cursor = "crosshair";
                } else if (m === 'circle') {
                    this.btns.shape.classList.add("active");
                    this.btns.shape.textContent = '⚪ 圆形';
                    this.canvas.style.pointerEvents = "auto";
                    this.wrapper.style.cursor = "crosshair";
                } else if (m === 'brush') {
                    this.btns.brush.classList.add("active");
                    this.btns.brush.textContent = '🖌️ 画笔';
                    this.canvas.style.pointerEvents = "auto";
                    this.wrapper.style.cursor = "crosshair";
                } else if (m === 'eraser') {
                    this.btns.brush.classList.add("active");
                    this.btns.brush.classList.add("active-danger"); 
                    this.btns.brush.textContent = '🧽 橡皮';
                    this.canvas.style.pointerEvents = "auto";
                    this.wrapper.style.cursor = "cell"; 
                }
            };
            
            nodeType.prototype.getPos = function(e) {
                const rect = this.wrapper.getBoundingClientRect();
                return {
                    x: (e.clientX - rect.left) / rect.width,
                    y: (e.clientY - rect.top) / rect.height
                };
            };

            nodeType.prototype.bindEvents = function() {
                const startDraw = (e) => {
                    if (e.button !== 0) return;
                    const m = this.state.mode;
                    // 如果是切片或删除切片模式，不进入 Canvas 绘图逻辑
                    if (m === 'none' || m === 'slice' || m === 'slice_delete') return;
                    
                    this.state.isDragging = true;
                    this.state.startPos = this.getPos(e);
                    
                    if (m === 'brush' || m === 'eraser') {
                        this.currentBrushPath = [this.state.startPos];
                    }
                };

                const moveDraw = (e) => {
                    if (!this.state.isDragging) return;
                    const m = this.state.mode;
                    const pos = this.getPos(e);
                    
                    this.renderCanvas(); 
                    const ctx = this.canvas.getContext("2d");
                    const w = this.canvas.width;
                    const h = this.canvas.height;
                    
                    if (m === 'eraser') ctx.globalCompositeOperation = 'destination-out';
                    else ctx.globalCompositeOperation = 'source-over';
                    
                    ctx.fillStyle = this.state.color;
                    ctx.strokeStyle = this.state.color;
                    ctx.lineWidth = this.state.brushSize * (w / this.wrapper.clientWidth); 

                    if (m === 'rect') {
                        const x = this.state.startPos.x * w;
                        const y = this.state.startPos.y * h;
                        const cw = (pos.x - this.state.startPos.x) * w;
                        const ch = (pos.y - this.state.startPos.y) * h;
                        ctx.fillRect(x, y, cw, ch);
                    } else if (m === 'circle') {
                        const x = this.state.startPos.x * w;
                        const y = this.state.startPos.y * h;
                        const cw = (pos.x - this.state.startPos.x) * w;
                        const ch = (pos.y - this.state.startPos.y) * h;
                        
                        ctx.beginPath();
                        ctx.ellipse(x + cw/2, y + ch/2, Math.abs(cw/2), Math.abs(ch/2), 0, 0, 2 * Math.PI);
                        ctx.fill();
                    } else if (m === 'brush' || m === 'eraser') {
                        this.currentBrushPath.push(pos);
                        ctx.lineCap = "round";
                        ctx.lineJoin = "round";
                        ctx.beginPath();
                        const start = this.currentBrushPath[0];
                        ctx.moveTo(start.x * w, start.y * h);
                        for(let p of this.currentBrushPath) ctx.lineTo(p.x * w, p.y * h);
                        ctx.stroke();
                    }
                    ctx.globalCompositeOperation = 'source-over';
                };

                const endDraw = (e) => {
                    if (!this.state.isDragging) return;
                    const m = this.state.mode;
                    const pos = this.getPos(e);
                    this.state.isDragging = false;
                    
                    if (m === 'rect' || m === 'circle') {
                        this.state.drawHistory.push({
                            type: m,
                            color: this.state.color,
                            x: Math.min(this.state.startPos.x, pos.x),
                            y: Math.min(this.state.startPos.y, pos.y),
                            w: Math.abs(pos.x - this.state.startPos.x),
                            h: Math.abs(pos.y - this.state.startPos.y)
                        });
                    } else if (m === 'brush' || m === 'eraser') {
                         this.currentBrushPath.push(pos);
                         this.state.drawHistory.push({
                             type: m,
                             color: this.state.color,
                             size: this.state.brushSize, 
                             points: this.currentBrushPath
                         });
                    }
                    this.renderCanvas(); 
                    this.syncBackend();
                };

                this.wrapper.addEventListener("mousedown", (e) => {
                    // 统一处理切片和切片删除
                    if(this.state.mode === 'slice' || this.state.mode === 'slice_delete') {
                        this.handleSliceStart(e);
                    } else {
                        startDraw(e);
                    }
                });
                window.addEventListener("mousemove", (e) => {
                    if(this.state.mode === 'slice') this.handleSliceMove(e);
                    else moveDraw(e);
                });
                window.addEventListener("mouseup", (e) => {
                    if(this.state.mode === 'slice') this.handleSliceEnd(e);
                    else endDraw(e);
                });
            };

            nodeType.prototype.handleSliceStart = function(e) {
                // 1. 如果点击的是切片线
                if(e.target.classList.contains("grsai-slice-line")) {
                    const idx = parseInt(e.target.dataset.index);
                    
                    // === 新增：删除模式逻辑 ===
                    if (this.state.mode === 'slice_delete') {
                        // 直接从数组中移除该切片
                        this.state.slices.splice(idx, 1);
                        this.renderSlices();
                        this.syncBackend();
                        return; // 结束，不进入拖动
                    }
                    
                    // 正常拖动逻辑 (仅在 slice 模式下)
                    if (this.state.mode === 'slice') {
                        this.state.dragIndex = idx;
                        this.state.isDragging = true;
                    }
                } 
                // 2. 如果点击的是空白区域
                else {
                    // 仅在添加模式下生效
                    if (this.state.mode === 'slice') {
                        const pos = this.getPos(e);
                        if (pos.y > 0 && pos.y < 1) {
                            this.state.slices.push(pos.y);
                            this.state.slices.sort((a,b)=>a-b);
                            this.renderSlices();
                            this.syncBackend();
                        }
                    }
                }
            };

            nodeType.prototype.handleSliceMove = function(e) {
                 if (!this.state.isDragging || this.state.mode !== 'slice') return;
                 const pos = this.getPos(e);
                 const idx = this.state.dragIndex;
                 if (idx >= 0 && idx < this.state.slices.length) {
                     this.state.slices[idx] = Math.max(0.001, Math.min(0.999, pos.y));
                     this.renderSlices();
                 }
            };
            
            nodeType.prototype.handleSliceEnd = function(e) {
                if (this.state.mode === 'slice' && this.state.isDragging) {
                    this.state.isDragging = false;
                    this.state.dragIndex = -1;
                    this.state.slices.sort((a,b)=>a-b);
                    this.renderSlices();
                    this.syncBackend();
                }
            };

            nodeType.prototype.loadImage = function(filename) {
                const url = api.apiURL(`/view?filename=${encodeURIComponent(filename)}&type=input`);
                this.imgEl.src = url;
                this.imgEl.onload = () => {
                    this.canvas.width = this.imgEl.naturalWidth;
                    this.canvas.height = this.imgEl.naturalHeight;
                    this.renderCanvas();
                    if(this.onResize) this.onResize(this.size);
                };
            };

            nodeType.prototype.renderCanvas = function() {
                const ctx = this.canvas.getContext("2d");
                const w = this.canvas.width;
                const h = this.canvas.height;
                ctx.clearRect(0, 0, w, h);
                
                this.state.drawHistory.forEach(item => {
                    // 核心：处理橡皮擦的混合模式
                    if (item.type === 'eraser') ctx.globalCompositeOperation = 'destination-out';
                    else ctx.globalCompositeOperation = 'source-over';

                    ctx.fillStyle = item.color;
                    ctx.strokeStyle = item.color;
                    
                    if (item.type === 'rect') {
                        ctx.fillRect(item.x * w, item.y * h, item.w * w, item.h * h);
                    } else if (item.type === 'circle') {
                        const cx = item.x * w + (item.w * w)/2;
                        const cy = item.y * h + (item.h * h)/2;
                        ctx.beginPath();
                        ctx.ellipse(cx, cy, (item.w*w)/2, (item.h*h)/2, 0, 0, 2*Math.PI);
                        ctx.fill();
                    } else if (item.type === 'brush' || item.type === 'eraser') {
                        ctx.lineWidth = item.size * (w / this.wrapper.clientWidth);
                        ctx.lineCap = "round";
                        ctx.lineJoin = "round";
                        ctx.beginPath();
                        const start = item.points[0];
                        ctx.moveTo(start.x * w, start.y * h);
                        for(let i=1; i<item.points.length; i++) {
                            ctx.lineTo(item.points[i].x * w, item.points[i].y * h);
                        }
                        ctx.stroke();
                    }
                });
                ctx.globalCompositeOperation = 'source-over';
            };

            nodeType.prototype.renderSlices = function() {
                this.sliceLayer.innerHTML = "";
                this.infoSpan.textContent = `${this.state.slices.length} 刀`;
                
                this.state.slices.forEach((y, i) => {
                    const line = document.createElement("div");
                    line.className = "grsai-slice-line";
                    line.style.top = (y * 100) + "%";
                    line.dataset.index = i;
                    
                    const label = document.createElement("div");
                    label.className = "grsai-slice-label";
                    label.textContent = (y * 100).toFixed(1) + "%";
                    
                    line.appendChild(label);
                    this.sliceLayer.appendChild(line);
                });
                
                // 在渲染后，如果当前是删除模式，更新切线的 cursor 样式
                if (this.state.mode === 'slice_delete') {
                    const lines = this.sliceLayer.querySelectorAll('.grsai-slice-line');
                    lines.forEach(l => l.style.cursor = "pointer");
                }
            };

            nodeType.prototype.syncBackend = function() {
                const sliceW = this.widgets.find(w => w.name === "切片数据");
                if (sliceW) sliceW.value = JSON.stringify(this.state.slices);
                
                const drawW = this.widgets.find(w => w.name === "drawing_data");
                if (drawW) drawW.value = JSON.stringify(this.state.drawHistory);
            };

            nodeType.prototype.handleUpload = function() {
                const input = document.createElement("input");
                input.type = "file"; input.accept = "image/*"; input.style.display="none";
                input.onchange = async () => {
                    if(input.files.length) {
                        const body = new FormData();
                        body.append("image", input.files[0]);
                        body.append("overwrite", "true");
                        const res = await api.fetchApi("/upload/image", {method:"POST", body});
                        if(res.status===200) {
                            const data = await res.json();
                            const w = this.widgets.find(x=>x.name==="图像");
                            if(w) { w.value = data.name; this.loadImage(data.name); }
                        }
                    }
                };
                document.body.appendChild(input); input.click(); document.body.removeChild(input);
            };
        }
    }
});