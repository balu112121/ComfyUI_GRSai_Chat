import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

// ========================================================
// 1. 样式定义
// ========================================================
const filterStyle = document.createElement("style");
filterStyle.textContent = `
    /* ... (保留原有样式) ... */
    .grsai-filter-container { display: flex; flex-wrap: wrap; gap: 10px; background: #1e1e1e; width: 100%; padding: 10px; box-sizing: border-box; overflow-y: auto; min-height: 100px; border-top: 1px solid #333; border-radius: 4px; align-content: start; }
    .grsai-media-wrapper { position: relative; width: 100%; height: 140px; background: #000; cursor: grab; overflow: hidden; border-bottom: 1px solid #333; user-select: none; }
    .grsai-media-wrapper:active { cursor: grabbing; }
    .grsai-filter-container.drawing-mode .grsai-media-wrapper { cursor: crosshair; }
    .grsai-media-wrapper.hover-point { cursor: grab !important; } 
    .grsai-filter-item { position: relative; background: #111; border: 1px solid #333; border-radius: 6px; overflow: hidden; transition: transform 0.2s, box-shadow 0.2s; display: flex; flex-direction: column; box-shadow: 0 2px 4px rgba(0,0,0,0.2); width: 170px; user-select: none; }
    .grsai-filter-item:hover { border-color: #666; transform: translateY(-2px); z-index: 10; }
    .grsai-filter-item.removed { opacity: 0.4; filter: grayscale(100%); transform: none; }
    .grsai-filter-item.sort-dragging { opacity: 0.5; border: 2px dashed #666; transform: scale(0.95); }
    .grsai-filter-item.drag-over { border-left: 4px solid #4caf50; }
    .grsai-media-content { width: 100%; height: 100%; object-fit: contain; display: block; pointer-events: auto; }
    .grsai-media-content.draggable-source { cursor: grab; }
    .grsai-annotation-canvas { position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: auto; z-index: 5; }
    .grsai-item-footer { padding: 4px; background: #1a1a1a; border-top: 1px solid #222; cursor: grab; }
    .grsai-item-input { width: 100%; border: 1px solid #333; background: #000; color: #ccc; padding: 3px 6px; font-size: 11px; outline: none; border-radius: 2px; }
    .grsai-item-input:focus { border-color: #555; background: #111; }
    .grsai-filter-toolbar { width: 100%; padding: 5px 10px; background: #252525; border-bottom: 1px solid #444; margin-bottom: 5px; display: flex; gap: 10px; align-items: center; color: #ccc; font-size: 12px; }
    .grsai-video-badge { position: absolute; top: 4px; right: 4px; background: rgba(0,0,0,0.6); color: #fff; font-size: 10px; padding: 2px 4px; border-radius: 3px; pointer-events: none; z-index: 6; }
    .grsai-filter-label { position: absolute; top: 0; left: 0; background: rgba(0,0,0,0.7); color: #fff; font-size: 10px; padding: 2px 6px; border-bottom-right-radius: 4px; pointer-events: none; z-index: 6; }
    .grsai-btn-group { position: absolute; bottom: 5px; right: 5px; display: flex; gap: 4px; z-index: 20; opacity: 0; transition: opacity 0.2s; }
    .grsai-filter-item:hover .grsai-btn-group { opacity: 1; }
    .grsai-icon-btn { width: 22px; height: 22px; color: white; border-radius: 3px; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.3); }
    .grsai-delete-btn { background: #d32f2f; } .grsai-crop-btn { background: #1976d2; } 
    .grsai-restore-btn { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); background: #2e8b32; color: white; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 12px; display: none; z-index: 21; }
    .grsai-filter-item.removed .grsai-restore-btn { display: block; } .grsai-filter-item.removed .grsai-btn-group { display: none; }
    
    /* 编辑器 */
    .grsai-editor-overlay { position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.85); z-index: 9999; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(2px); }
    .grsai-editor-window { width: 95vw; height: 92vh; background: #202020; border: 1px solid #444; border-radius: 4px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); display: grid; grid-template-columns: 80px 1fr 320px; grid-template-rows: 1fr 45px; overflow: hidden; }
    .grsai-editor-left { grid-row: 1 / 2; grid-column: 1 / 2; background: #181818; border-right: 1px solid #333; display: flex; flex-direction: column; align-items: center; padding: 15px 5px; gap: 10px; overflow-y: auto; }
    .grsai-editor-center { grid-row: 1 / 2; grid-column: 2 / 3; background-color: #121212; position: relative; overflow: hidden; display: flex; justify-content: center; align-items: center; }
    .grsai-editor-right { grid-row: 1 / 2; grid-column: 3 / 4; background: #1a1a1a; border-left: 1px solid #333; display: flex; flex-direction: column; padding: 0; }
    .grsai-editor-header { padding: 10px; background: #252525; border-bottom: 1px solid #333; font-size: 12px; font-weight: bold; color: #ddd; }
    .grsai-editor-textarea { flex: 1; width: 100%; background: #111; color: #eee; border: none; resize: none; padding: 12px; font-family: sans-serif; font-size: 14px; line-height: 1.6; outline: none; box-sizing: border-box; }
    .grsai-editor-textarea:focus { background: #0a0a0a; }
    .grsai-editor-bottom { grid-row: 2 / 3; grid-column: 1 / 4; background: #222; border-top: 1px solid #333; display: flex; align-items: center; justify-content: space-between; padding: 0 15px; }
    .grsai-tool-item { width: 100%; padding: 8px 0; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #888; cursor: pointer; transition: all 0.2s; border-left: 3px solid transparent; font-size: 11px; user-select: none; }
    .grsai-tool-item:hover { color: #ccc; background: #222; }
    .grsai-tool-item.active { color: #fff; background: #252525; border-left-color: #4caf50; }
    .grsai-tool-icon { font-size: 20px; margin-bottom: 4px; }
    .grsai-canvas-layer { display: block; cursor: crosshair; box-shadow: 0 0 0 1px #333; }
    .grsai-btn { padding: 5px 15px; border-radius: 3px; border: 1px solid #444; cursor: pointer; font-size: 12px; height: 28px; }
    .grsai-btn-primary { background: #2e7d32; color: white; border-color: #2e7d32; }
    .grsai-btn-cancel { background: #333; color: #ccc; }
    .grsai-editor-info { color: #666; font-size: 11px; }
    .grsai-prop-bottom { margin-top: auto; width: 100%; padding-top: 15px; border-top: 1px solid #333; display: flex; flex-direction: column; align-items: center; gap: 10px; }
    .grsai-prop-label { font-size: 10px; color: #666; }
    .grsai-rgb-picker { width: 80%; height: 24px; border: 1px solid #444; padding: 0; background: none; cursor: pointer; margin-bottom: 5px; }
    .grsai-color-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; padding: 5px; width: 80%; }
    .grsai-color-swatch { width: 100%; aspect-ratio: 1; border: 1px solid #555; cursor: pointer; border-radius: 4px; transition: transform 0.1s; box-shadow: 0 1px 2px rgba(0,0,0,0.3); }
    .grsai-color-swatch:hover { transform: scale(1.05); border-color: #999; }
    .grsai-color-swatch.active { border: 2px solid #fff; box-shadow: 0 0 4px #fff; transform: scale(1.1); z-index: 2; }
`;
document.head.appendChild(filterStyle);

// 全局变量
let GR_MARKER_SIZE = 30; 
let GR_MARKER_COLOR = "#FF0000";
let GR_COLOR_HISTORY = ["#FF0000", "#00FF00", "#0088FF", "#FFBB00", "#FFFFFF", "#FFFF00"];

// 辅助函数
function getCircledNumber(n) {
    if (n < 1 || n > 50) return `(${n})`; 
    if (n <= 20) return String.fromCharCode(0x2460 + n - 1);
    if (n <= 35) return String.fromCharCode(0x3251 + n - 21);
    return String.fromCharCode(0x32B1 + n - 36);
}
function clamp(val, min, max) { return Math.min(Math.max(val, min), max); }
function getRenderRect(containerW, containerH, imgNaturalW, imgNaturalH) {
    if (!imgNaturalW || !imgNaturalH) return { x:0, y:0, w:containerW, h:containerH };
    const ratioContainer = containerW / containerH; const ratioImg = imgNaturalW / imgNaturalH;
    let w, h, x, y;
    if (ratioImg > ratioContainer) { w = containerW; h = containerW / ratioImg; x = 0; y = (containerH - h) / 2; } 
    else { h = containerH; w = containerH * ratioImg; y = 0; x = (containerW - w) / 2; }
    return { x, y, w, h };
}

// 绘图辅助 - 标记点
function grsaiDrawTeardrop(ctx, x, y, size, color, text, isSelected) {
    const radius = size * 0.4; const headCenterY = y - size + radius; 
    ctx.save(); ctx.beginPath(); ctx.moveTo(x, y); 
    ctx.quadraticCurveTo(x - radius * 0.8, y - size * 0.5, x - radius, headCenterY);
    ctx.arc(x, headCenterY, radius, Math.PI, 0); 
    ctx.quadraticCurveTo(x + radius * 0.8, y - size * 0.5, x, y); ctx.closePath();
    if (isSelected) { ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = color; ctx.fill(); ctx.globalAlpha = 1.0; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = `bold ${Math.max(10, radius * 1.2)}px Arial`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, x, headCenterY); ctx.restore();
}
// 绘图辅助 - 画笔
function grsaiDrawBrush(ctx, points, size, color, w, h) {
    if (!points || points.length < 2) return;
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = color; ctx.lineWidth = size;
    ctx.beginPath(); ctx.moveTo(points[0].x * w, points[0].y * h);
    for(let i=1; i<points.length; i++) {
        const p1 = points[i-1]; const p2 = points[i];
        const midX = (p1.x + p2.x) / 2 * w; const midY = (p1.y + p2.y) / 2 * h;
        ctx.quadraticCurveTo(p1.x * w, p1.y * h, midX, midY);
    }
    ctx.lineTo(points[points.length-1].x * w, points[points.length-1].y * h);
    ctx.stroke(); ctx.restore();
}
// 绘图辅助 - 图形 (修复箭头)
function grsaiDrawShape(ctx, shape, w, h) {
    const x = shape.x * w; const y = shape.y * h;
    const ex = shape.endX * w; const ey = shape.endY * h;
    const size = shape.size * (w / 512.0); 
    const color = shape.color;

    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = size;

    if (shape.shapeType === 'rect') {
        const left = Math.min(x, ex), top = Math.min(y, ey);
        const width = Math.abs(ex - x), height = Math.abs(ey - y);
        ctx.strokeRect(left, top, width, height);
    } 
    else if (shape.shapeType === 'circle') {
        const left = Math.min(x, ex), top = Math.min(y, ey);
        const width = Math.abs(ex - x), height = Math.abs(ey - y);
        ctx.beginPath();
        ctx.ellipse(left + width/2, top + height/2, width/2, height/2, 0, 0, 2 * Math.PI);
        ctx.stroke();
    }
    else if (shape.shapeType === 'arrow') {
        const angle = Math.atan2(ey - y, ex - x);
        const headLen = size * 3.5; 
        const headAngle = Math.PI / 6;
        
        // 计算颈部退缩点 (防止线条穿透)
        const neckDist = headLen * 0.8;
        const neckX = ex - neckDist * Math.cos(angle);
        const neckY = ey - neckDist * Math.sin(angle);

        // 1. 画主线 (只画到颈部)
        ctx.beginPath(); 
        ctx.moveTo(x, y); 
        ctx.lineTo(neckX, neckY); 
        ctx.stroke();
        
        // 2. 画实心箭头
        ctx.beginPath();
        ctx.moveTo(ex, ey); // 顶点
        ctx.lineTo(
            ex - headLen * Math.cos(angle - headAngle), 
            ey - headLen * Math.sin(angle - headAngle)
        );
        ctx.lineTo(
            ex - headLen * Math.cos(angle + headAngle), 
            ey - headLen * Math.sin(angle + headAngle)
        );
        ctx.closePath();
        ctx.fill(); 
    }
    ctx.restore();
}


function isVideoFile(url) { if(!url) return false; return /\.(mp4|webm|mov|avi|mkv)/i.test(url); }

// ========================================================
// 2. 拖放逻辑 (修复：支持所有涂鸦带出 + 强制原图上传)
// ========================================================
(function setupGlobalDragDrop() {
    if (window._grsai_drag_initialized) return; 
    window._grsai_drag_initialized = true;
    window.addEventListener("dragover", (event) => { if (event.dataTransfer.types.includes("text/grsai-slice-data")) { event.preventDefault(); event.stopPropagation(); event.dataTransfer.dropEffect = "copy"; } }, true);
    window.addEventListener("drop", async (event) => {
        const rawData = event.dataTransfer.getData("text/grsai-slice-data");
        if (rawData) {
            if (event.target.closest(".grsai-filter-container")) return; 
            event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation(); 
            try {
                const dropInfo = JSON.parse(rawData);
                
                // 辅助绘制: 支持 shape 和 brush
                const burnAnnotations = (ctx, w, h, annos, cropInfo=null) => {
                    if (!annos || annos.length === 0) return;
                    const scale = w / 512.0; 
                    
                    // 1. 图形 (Shape)
                    annos.filter(a => a.type === 'shape').forEach(s => {
                         ctx.save();
                         // 如果有裁剪，需要转换坐标
                         if(cropInfo) {
                             let cx=cropInfo.x, cy=cropInfo.y, cw=cropInfo.w, ch=cropInfo.h;
                             if(cw<0){cx+=cw;cw=Math.abs(cw);} if(ch<0){cy+=ch;ch=Math.abs(ch);}
                             // 将相对坐标转换为绝对像素
                             const absX = (s.x - cx) / cw * w;
                             const absY = (s.y - cy) / ch * h;
                             const absEndX = (s.endX - cx) / cw * w;
                             const absEndY = (s.endY - cy) / ch * h;
                             // 构造临时对象绘制，避免修改原数据
                             const tempS = {...s, x: absX/w, y: absY/h, endX: absEndX/w, endY: absEndY/h }; 
                             grsaiDrawShape(ctx, tempS, w, h);
                         } else {
                             grsaiDrawShape(ctx, s, w, h);
                         }
                         ctx.restore();
                    });

                    // 2. 画笔 (Brush)
                    annos.filter(a => a.type === 'brush').forEach(b => {
                        ctx.save();
                        if(cropInfo) {
                             let cx=cropInfo.x, cy=cropInfo.y, cw=cropInfo.w, ch=cropInfo.h;
                             if(cw<0){cx+=cw;cw=Math.abs(cw);} if(ch<0){cy+=ch;ch=Math.abs(ch);}
                             // 转换所有点
                             const newPoints = b.points.map(p => ({
                                 x: (p.x - cx) / cw,
                                 y: (p.y - cy) / ch
                             }));
                             grsaiDrawBrush(ctx, newPoints, b.size * scale, b.color, w, h);
                        } else {
                             grsaiDrawBrush(ctx, b.points, b.size * scale, b.color, w, h);
                        }
                        ctx.restore();
                    });

                    // 3. 标记点 (Marker)
                    let idx = 1;
                    annos.filter(a => !a.type || a.type === 'point').forEach((p) => {
                        let px, py;
                        if (cropInfo) {
                            let cx=cropInfo.x, cy=cropInfo.y, cw=cropInfo.w, ch=cropInfo.h;
                            if(cw<0){cx+=cw;cw=Math.abs(cw);} if(ch<0){cy+=ch;ch=Math.abs(ch);}
                            if (p.x >= cx && p.x <= cx+cw && p.y >= cy && p.y <= cy+ch) {
                                let localX = (p.x - cx) / cw; let localY = (p.y - cy) / ch;
                                px = localX * w; py = localY * h;
                                const pSize = (p.size || 30) * scale;
                                grsaiDrawTeardrop(ctx, px, py, pSize, p.color, String(idx++), false);
                            }
                        } else {
                            px = p.x * w; py = p.y * h;
                            const pSize = (p.size || 30) * scale;
                            grsaiDrawTeardrop(ctx, px, py, pSize, p.color, String(idx++), false);
                        }
                    });
                };

                let realFilename = dropInfo.video_filename || dropInfo.filename;
                let uploadData = { name: realFilename, subfolder: dropInfo.subfolder, type: dropInfo.type };
                
                // 判断是否需要烧录（裁剪或涂鸦）
                const hasCrop = !!dropInfo.cropTarget;
                const hasAnnos = dropInfo.annotations && dropInfo.annotations.length > 0;
                
                let finalBlob = null;
                let uploadName = realFilename;

                if (hasCrop || hasAnnos) {
                    // === 1. 烧录逻辑 (Canvas Drawing) ===
                    uploadName = realFilename.replace(/_grsai_filter_temp.*/, "") + "_extract_" + Date.now() + ".png";
                    const viewUrl = api.apiURL(`/view?filename=${realFilename}&type=${dropInfo.type}&subfolder=${dropInfo.subfolder}`);
                    const isVideo = /\.(mp4|webm|mov|avi|mkv)$/i.test(realFilename);
                    
                    if (isVideo) {
                        const video = document.createElement("video");
                        video.crossOrigin = "Anonymous"; video.src = viewUrl; video.muted = true;
                        video.style.display = 'none'; document.body.appendChild(video);
                        await new Promise((resolve) => {
                            video.onloadeddata = () => { video.currentTime = 0.1; };
                            video.onseeked = () => resolve();
                            setTimeout(resolve, 3000);
                        });
                        
                        let sx=0, sy=0, sw=video.videoWidth, sh=video.videoHeight;
                        if(hasCrop) {
                            const c = dropInfo.cropTarget;
                            sx = c.x * video.videoWidth; sy = c.y * video.videoHeight;
                            sw = c.w * video.videoWidth; sh = c.h * video.videoHeight;
                        }
                        
                        const canvas = document.createElement("canvas"); 
                        canvas.width = sw; canvas.height = sh;
                        const ctx = canvas.getContext("2d");
                        ctx.drawImage(video, sx, sy, sw, sh, 0, 0, sw, sh);
                        burnAnnotations(ctx, sw, sh, dropInfo.annotations, hasCrop ? dropInfo.cropTarget : null);
                        
                        finalBlob = await new Promise(r => canvas.toBlob(r, "image/png"));
                        document.body.removeChild(video);
                    } else {
                        const img = new Image(); img.crossOrigin = "Anonymous";
                        await new Promise((r) => { img.onload = r; img.src = viewUrl; });
                        
                        let sx=0, sy=0, sw=img.width, sh=img.height;
                        if(hasCrop) {
                            const c = dropInfo.cropTarget;
                            sx = c.x * img.width; sy = c.y * img.height;
                            sw = c.w * img.width; sh = c.h * img.height;
                        }

                        const canvas = document.createElement("canvas"); 
                        canvas.width = sw; canvas.height = sh;
                        const ctx = canvas.getContext("2d");
                        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
                        burnAnnotations(ctx, sw, sh, dropInfo.annotations, hasCrop ? dropInfo.cropTarget : null);
                        
                        finalBlob = await new Promise(r => canvas.toBlob(r, "image/png"));
                    }
                } else {
                    // === 2. 原图透传逻辑 (修复BUG) ===
                    // 如果没有裁剪也没有涂鸦，我们必须把原图从 temp (或 output) 抓取并上传到 input
                    // 这样 LoadImage 节点才能正确引用它
                    const viewUrl = api.apiURL(`/view?filename=${realFilename}&type=${dropInfo.type}&subfolder=${dropInfo.subfolder}`);
                    try {
                        finalBlob = await fetch(viewUrl).then(r => r.blob());
                        // 保持原文件名，Comfy会自动处理重名
                        uploadName = realFilename;
                    } catch (e) {
                        console.error("Failed to fetch raw image for transfer:", e);
                    }
                }

                // 统一执行上传 (将图片放入 input 文件夹)
                if (finalBlob) {
                    const formData = new FormData();
                    formData.append("image", finalBlob, uploadName);
                    formData.append("overwrite", "false"); 
                    formData.append("type", "input"); // 关键：强制上传到 input 类型
                    const uploadRes = await api.fetchApi("/upload/image", { method: "POST", body: formData });
                    const resJson = await uploadRes.json();
                    uploadData.name = resJson.name; // 更新为 input 目录下的新文件名
                }

                let nodeType = "LoadImage";
                const node = LiteGraph.createNode(nodeType);
                if (node) {
                    const rect = app.canvas.canvas.getBoundingClientRect(); 
                    node.pos = app.canvas.convertCanvasToOffset([event.clientX - rect.left, event.clientY - rect.top]); 
                    app.graph.add(node);
                    
                    let widget = node.widgets.find(w => w.name === "image" || w.name === "video" || w.name === "upload");
                    if (widget) widget.value = uploadData.name;
                    
                    app.canvas.selectNode(node); 
                    app.graph.setDirtyCanvas(true, true);
                }
            } catch (e) { console.error("Grsai Drop Error:", e); }
            return false;
        }
    }, true); 
})();

// ========================================================
// 3. GrsaiFullEditor (完整功能版)
// ========================================================
class GrsaiFullEditor {
    constructor(imgUrl, initialData, onSave, onCancel) {
        this.imgUrl = imgUrl;
        this.isVideo = isVideoFile(imgUrl);
        this.crops = initialData.crops ? JSON.parse(JSON.stringify(initialData.crops)) : [];
        this.annotations = initialData.annotations ? JSON.parse(JSON.stringify(initialData.annotations)) : [];
        
        this.markers = this.annotations.filter(a => !a.type || a.type === 'point');
        this.brushes = this.annotations.filter(a => a.type === 'brush');
        this.shapes = this.annotations.filter(a => a.type === 'shape');
        
        this.noteText = initialData.note || "";
        this.onSave = onSave; this.onCancel = onCancel;
        
        this.activeTool = 'marker'; 
        this.shapeMode = 0; 
        
        this.isDragging = false; this.dragStart = { x: 0, y: 0 }; 
        this.tempCrop = null; this.currentStroke = null; this.tempShape = null;

        this.createUI(); this.loadMedia();
    }

    createUI() {
        this.overlay = document.createElement("div"); this.overlay.className = "grsai-editor-overlay";
        const win = document.createElement("div"); win.className = "grsai-editor-window";
        
        const leftPanel = document.createElement("div"); leftPanel.className = "grsai-editor-left";
        this.toolBtns = {};
        const addTool = (id, icon, name, onClickOverride) => {
            const btn = document.createElement("div"); btn.className = "grsai-tool-item";
            btn.innerHTML = `<span class="grsai-tool-icon">${icon}</span><span>${name}</span>`;
            btn.onclick = onClickOverride || (() => this.setTool(id));
            leftPanel.appendChild(btn);
            this.toolBtns[id] = btn;
            return btn;
        };
        
        addTool('marker', '📍', '标记点');
        addTool('brush', '🖌️', '画笔');
        this.shapeBtn = addTool('shape', '⬜', '图形', () => this.toggleShapeTool());
        addTool('crop', '✂️', '裁剪');
        
        const btnClear = document.createElement("div"); btnClear.className = "grsai-tool-item";
        btnClear.innerHTML = `<span class="grsai-tool-icon">🗑️</span><span>清空</span>`;
        btnClear.style.color = "#d32f2f";
        btnClear.onclick = () => { if(confirm("确定清空所有内容吗？")) { this.markers=[]; this.crops=[]; this.brushes=[]; this.shapes=[]; this.redraw(); } };
        leftPanel.appendChild(btnClear);

        const propBottom = document.createElement("div"); propBottom.className = "grsai-prop-bottom";
        const labelSize = document.createElement("div"); labelSize.className = "grsai-prop-label"; labelSize.innerText = "笔触大小";
        const sizeInput = document.createElement("input"); sizeInput.type = "range"; sizeInput.min = "5"; sizeInput.max = "80"; 
        sizeInput.value = GR_MARKER_SIZE; sizeInput.style.width = "60px";
        sizeInput.oninput = (e) => { GR_MARKER_SIZE = parseInt(e.target.value); };
        
        const labelColor = document.createElement("div"); labelColor.className = "grsai-prop-label"; labelColor.innerText = "颜色选择";
        const rgbPicker = document.createElement("input"); 
        rgbPicker.type = "color"; rgbPicker.className = "grsai-rgb-picker";
        rgbPicker.value = GR_MARKER_COLOR;
        rgbPicker.onchange = (e) => { this.setColor(e.target.value); };

        this.colorGrid = document.createElement("div"); this.colorGrid.className = "grsai-color-grid";
        this.updateColorHistoryUI();

        propBottom.append(labelSize, sizeInput, labelColor, rgbPicker, this.colorGrid);
        leftPanel.appendChild(propBottom);

        const centerPanel = document.createElement("div"); centerPanel.className = "grsai-editor-center"; this.containerRef = centerPanel;
        const rightPanel = document.createElement("div"); rightPanel.className = "grsai-editor-right";
        const header = document.createElement("div"); header.className = "grsai-editor-header"; header.innerHTML = "📝 提示词";
        this.textarea = document.createElement("textarea"); this.textarea.className = "grsai-editor-textarea";
        this.textarea.value = this.noteText; this.textarea.placeholder = "输入提示词... 点击标记点自动插入数字。";
        rightPanel.append(header, this.textarea);
        const bottomPanel = document.createElement("div"); bottomPanel.className = "grsai-editor-bottom";
        this.infoText = document.createElement("div"); this.infoText.className = "grsai-editor-info";
        const btnCancel = document.createElement("button"); btnCancel.className = "grsai-btn grsai-btn-cancel"; btnCancel.innerText = "取消"; btnCancel.onclick = () => this.close();
        const btnSave = document.createElement("button"); btnSave.className = "grsai-btn grsai-btn-primary"; btnSave.innerText = "保存更改"; btnSave.onclick = () => this.save();
        bottomPanel.append(this.infoText, btnCancel, btnSave);
        win.append(leftPanel, centerPanel, rightPanel, bottomPanel);
        this.overlay.appendChild(win); document.body.appendChild(this.overlay);
        
        this.setTool('marker');
    }

    setColor(color) {
        GR_MARKER_COLOR = color;
        const idx = GR_COLOR_HISTORY.indexOf(color);
        if (idx > -1) GR_COLOR_HISTORY.splice(idx, 1);
        GR_COLOR_HISTORY.unshift(color);
        if (GR_COLOR_HISTORY.length > 6) GR_COLOR_HISTORY.pop();
        this.updateColorHistoryUI();
        const picker = this.overlay.querySelector(".grsai-rgb-picker");
        if (picker) picker.value = color;
    }

    updateColorHistoryUI() {
        this.colorGrid.innerHTML = "";
        GR_COLOR_HISTORY.forEach(c => {
            const s = document.createElement("div"); s.className = `grsai-color-swatch ${c === GR_MARKER_COLOR ? 'active' : ''}`;
            s.style.backgroundColor = c; 
            s.onclick = () => this.setColor(c);
            this.colorGrid.appendChild(s);
        });
    }

    toggleShapeTool() {
        this.shapeMode = (this.shapeMode + 1) % 4; 
        const icons = ['⬜', '⬜', '⭕', '↗️'];
        const names = ['图形', '矩形', '圆形', '箭头'];
        const iconSpan = this.shapeBtn.querySelector(".grsai-tool-icon");
        const nameSpan = this.shapeBtn.querySelectorAll("span")[1];
        if (this.shapeMode === 0) {
            this.setTool('marker');
            iconSpan.innerText = icons[0]; nameSpan.innerText = names[0];
            this.shapeBtn.classList.remove('active');
        } else {
            this.setTool('shape');
            iconSpan.innerText = icons[this.shapeMode]; nameSpan.innerText = names[this.shapeMode];
        }
    }

    setTool(tool) {
        this.activeTool = tool;
        Object.values(this.toolBtns).forEach(b => b.classList.remove('active'));
        if (this.toolBtns[tool]) this.toolBtns[tool].classList.add('active');
        if (tool !== 'shape') {
            this.shapeMode = 0;
            const iconSpan = this.shapeBtn.querySelector(".grsai-tool-icon");
            const nameSpan = this.shapeBtn.querySelectorAll("span")[1];
            iconSpan.innerText = '⬜'; nameSpan.innerText = '图形';
        }
        if(this.canvas) {
            this.canvas.style.cursor = (tool === 'crop' || tool === 'shape') ? 'crosshair' : 'default';
        }
        this.isDragging = false; this.tempCrop = null; this.currentStroke = null; this.tempShape = null;
        this.redraw();
    }

    loadMedia() {
        if (this.isVideo) { this.media = document.createElement("video"); this.media.muted = true; this.media.loop = true; this.media.autoplay = true; } else { this.media = new Image(); }
        this.media.crossOrigin = "Anonymous"; this.media.src = this.imgUrl;
        const onLoaded = () => {
            this.mediaW = this.isVideo ? this.media.videoWidth : this.media.naturalWidth;
            this.mediaH = this.isVideo ? this.media.videoHeight : this.media.naturalHeight;
            this.infoText.innerText = `${this.mediaW} x ${this.mediaH}`; this.initCanvas();
        };
        if (this.isVideo) this.media.onloadedmetadata = onLoaded; else this.media.onload = onLoaded;
    }

    initCanvas() {
        const rect = this.containerRef.getBoundingClientRect();
        const maxWidth = rect.width - 40; const maxHeight = rect.height - 40;
        const ratio = Math.min(maxWidth / this.mediaW, maxHeight / this.mediaH);
        this.renderW = Math.floor(this.mediaW * ratio); this.renderH = Math.floor(this.mediaH * ratio);
        
        this.canvas = document.createElement("canvas"); this.canvas.className = "grsai-canvas-layer"; 
        this.canvas.width = this.renderW; this.canvas.height = this.renderH;
        this.setTool(this.activeTool); 
        this.ctx = this.canvas.getContext("2d");
        this.containerRef.innerHTML = ""; this.containerRef.appendChild(this.canvas);
        
        this.canvas.addEventListener("contextmenu", (e) => { e.preventDefault(); e.stopPropagation(); return false; }, true);
        this.canvas.addEventListener("mousedown", (e) => this.onMouseDown(e));
        window.addEventListener("mousemove", (e) => this.onMouseMove(e));
        window.addEventListener("mouseup", (e) => this.onMouseUp(e));
        this.renderLoop();
    }

    getNormCoords(e) {
        const rect = this.canvas.getBoundingClientRect();
        return { x: clamp((e.clientX - rect.left) / this.renderW, 0, 1), y: clamp((e.clientY - rect.top) / this.renderH, 0, 1) };
    }

    onMouseDown(e) {
        if (e.target !== this.canvas) return;
        const pos = this.getNormCoords(e);
        
        if (e.button === 0) { // 左键：添加或开始拖拽
            this.isDragging = true;
            this.dragStart = pos;

            if (this.activeTool === 'crop') {
                this.tempCrop = { x: pos.x, y: pos.y, w: 0, h: 0 };
            } else if (this.activeTool === 'marker') {
                this.addMarker(pos.x, pos.y);
            } else if (this.activeTool === 'brush') {
                this.currentStroke = { type: 'brush', points: [{x: pos.x, y: pos.y}], color: GR_MARKER_COLOR, size: GR_MARKER_SIZE };
                this.brushes.push(this.currentStroke);
            } else if (this.activeTool === 'shape') {
                let sType = 'rect';
                if (this.shapeMode === 2) sType = 'circle';
                if (this.shapeMode === 3) sType = 'arrow';
                this.tempShape = { 
                    type: 'shape', shapeType: sType, 
                    x: pos.x, y: pos.y, endX: pos.x, endY: pos.y, 
                    color: GR_MARKER_COLOR, size: GR_MARKER_SIZE 
                };
            }
        } 
        else if (e.button === 2) { // 右键：删除逻辑
            e.preventDefault(); e.stopPropagation();
            let changed = false;
            
            // 1. 删除标记点并同步右侧文本
            const scale = this.renderW / 512.0;
            for (let i = this.markers.length - 1; i >= 0; i--) {
                const p = this.markers[i];
                const pSize = (p.size || 30) * scale;
                const radius = pSize * 0.4;
                const headCy = p.y * this.renderH - pSize + radius;
                const px = p.x * this.renderW;

                // 判定：点击位置是否在标记点头部
                if (Math.hypot(px - pos.x * this.renderW, headCy - pos.y * this.renderH) < radius * 2.5) { 
                    const targetIdx = i + 1; // 被删点的序号
                    const charToRemove = getCircledNumber(targetIdx);
                    
                    // 从数组删除
                    this.markers.splice(i, 1); 

                    // 同步文本框：移除该序号，并让后续序号全部减1
                    let text = this.textarea.value;
                    text = text.replace(charToRemove, ""); // 移除被删的序号

                    // 重新排列后续序号：如删了②，则原来的③变②，④变③...
                    for (let nextIdx = targetIdx + 1; nextIdx <= this.markers.length + 1; nextIdx++) {
                        const oldChar = getCircledNumber(nextIdx);
                        const newChar = getCircledNumber(nextIdx - 1);
                        text = text.split(oldChar).join(newChar);
                    }
                    this.textarea.value = text;

                    changed = true; 
                    break; 
                }
            }
            if(changed) { this.redraw(); return; }

            // 2. 删除裁剪框
            for (let i = this.crops.length - 1; i >= 0; i--) {
                if (this.hitTestBox(pos, this.crops[i])) { this.crops.splice(i, 1); changed = true; break; }
            }
            if(changed) { this.redraw(); return; }

            // 3. 删除图形 (矩形/圆/箭头)
            for (let i = this.shapes.length - 1; i >= 0; i--) {
                const s = this.shapes[i];
                const box = { x: Math.min(s.x, s.endX), y: Math.min(s.y, s.endY), w: Math.abs(s.endX - s.x), h: Math.abs(s.endY - s.y) };
                if (pos.x >= box.x - 0.02 && pos.x <= box.x + box.w + 0.02 && pos.y >= box.y - 0.02 && pos.y <= box.y + box.h + 0.02) {
                    this.shapes.splice(i, 1); changed = true; break;
                }
            }
            if(changed) { this.redraw(); return; }

            // 4. 删除画笔线条
            const mousePixelX = pos.x * this.renderW; const mousePixelY = pos.y * this.renderH;
            for (let i = this.brushes.length - 1; i >= 0; i--) {
                const stroke = this.brushes[i];
                if (!stroke.points || stroke.points.length < 2) continue;
                let hit = false;
                for(let j=1; j<stroke.points.length; j++) {
                    const p1 = stroke.points[j-1]; const p2 = stroke.points[j];
                    const x1 = p1.x * this.renderW, y1 = p1.y * this.renderH;
                    const x2 = p2.x * this.renderW, y2 = p2.y * this.renderH;
                    if(this.pointToLineDist(mousePixelX, mousePixelY, x1, y1, x2, y2) < 10) { hit = true; break; }
                }
                if (hit) { this.brushes.splice(i, 1); changed = true; break; }
            }
            if(changed) this.redraw();
        }
    }

    pointToLineDist(x, y, x1, y1, x2, y2) {
        const A = x - x1; const B = y - y1; const C = x2 - x1; const D = y2 - y1;
        const dot = A * C + B * D; const len_sq = C * C + D * D;
        let param = -1; if (len_sq !== 0) param = dot / len_sq;
        let xx, yy; if (param < 0) { xx = x1; yy = y1; } else if (param > 1) { xx = x2; yy = y2; } else { xx = x1 + param * C; yy = y1 + param * D; }
        const dx = x - xx; const dy = y - yy; return Math.sqrt(dx * dx + dy * dy);
    }

    hitTestBox(pos, c) {
        let {x, y, w, h} = c; if(w<0){x+=w;w=Math.abs(w);} if(h<0){y+=h;h=Math.abs(h);}
        return pos.x >= x && pos.x <= x+w && pos.y >= y && pos.y <= y+h;
    }

    onMouseMove(e) {
        if (!this.isDragging) return;
        const pos = this.getNormCoords(e);
        
        if (this.activeTool === 'crop' && this.tempCrop) {
            this.tempCrop.w = pos.x - this.dragStart.x; this.tempCrop.h = pos.y - this.dragStart.y;
        } else if (this.activeTool === 'brush' && this.currentStroke) {
            this.currentStroke.points.push({x: pos.x, y: pos.y});
        } else if (this.activeTool === 'shape' && this.tempShape) {
            this.tempShape.endX = pos.x; this.tempShape.endY = pos.y;
        }
    }

    onMouseUp(e) {
        if (this.isDragging) {
            this.isDragging = false;
            if (this.activeTool === 'crop' && this.tempCrop) {
                let { x, y, w, h } = this.tempCrop;
                if (w < 0) { x += w; w = Math.abs(w); } if (h < 0) { y += h; h = Math.abs(h); }
                if (w > 0.01 && h > 0.01) this.crops.push({ x, y, w, h });
            } else if (this.activeTool === 'shape' && this.tempShape) {
                if (Math.abs(this.tempShape.endX - this.tempShape.x) > 0.01 || Math.abs(this.tempShape.endY - this.tempShape.y) > 0.01) {
                    this.shapes.push(this.tempShape);
                }
            }
            this.tempCrop = null; this.currentStroke = null; this.tempShape = null;
        }
    }

    addMarker(x, y) {
        const newIdx = this.markers.length + 1;
        this.markers.push({ x, y, size: GR_MARKER_SIZE, color: GR_MARKER_COLOR, type: 'point' });
        this.insertTextAtCursor(getCircledNumber(newIdx));
    }

    insertTextAtCursor(text) {
        const el = this.textarea; const start = el.selectionStart; const end = el.selectionEnd;
        el.value = el.value.substring(0, start) + text + el.value.substring(end);
        el.selectionStart = el.selectionEnd = start + text.length; el.focus();
    }

    renderLoop() { if (!document.body.contains(this.overlay)) return; this.redraw(); requestAnimationFrame(() => this.renderLoop()); }

    // [替换 GrsaiFullEditor 类中的 redraw 方法]
    redraw() {
        if (!this.ctx) return;
        const w = this.canvas.width; const h = this.canvas.height;
        this.ctx.clearRect(0, 0, w, h);
        
        // 1. 底层媒体
        this.ctx.fillStyle = "#000"; this.ctx.fillRect(0, 0, w, h);
        this.ctx.drawImage(this.media, 0, 0, w, h);
        
        // 2. 绘制图形 (底层)
        this.shapes.forEach(s => grsaiDrawShape(this.ctx, s, w, h));
        if (this.tempShape) grsaiDrawShape(this.ctx, this.tempShape, w, h);

        // 3. 绘制画笔线条
        this.brushes.forEach(stroke => grsaiDrawBrush(this.ctx, stroke.points, stroke.size * (w/512), stroke.color, w, h));
        if (this.currentStroke) grsaiDrawBrush(this.ctx, this.currentStroke.points, this.currentStroke.size * (w/512), this.currentStroke.color, w, h);

        // 4. 绘制裁剪框 (多色轮循)
        const cropColors = ["#FF0000", "#00FF00", "#0088FF", "#FFFF00", "#FF00FF", "#00FFFF"];
        
        if (this.activeTool === 'crop' || this.crops.length > 0) {
            this.ctx.lineWidth = 2; 
            this.ctx.setLineDash([6, 4]); // 虚线

            const strokeRect = (c, i) => {
                const color = cropColors[i % cropColors.length];
                this.ctx.strokeStyle = color;
                this.ctx.fillStyle = color;

                let dx = c.x, dy = c.y, dw = c.w, dh = c.h;
                if (dw < 0) { dx += dw; dw = Math.abs(dw); } 
                if (dh < 0) { dy += dh; dh = Math.abs(dh); }
                
                this.ctx.strokeRect(dx * w, dy * h, dw * w, dh * h);
                
                if(i !== undefined) { 
                    this.ctx.save();
                    this.ctx.font="bold 14px sans-serif";
                    this.ctx.shadowColor = "rgba(0,0,0,0.8)";
                    this.ctx.shadowBlur = 4;
                    this.ctx.fillText(`裁剪 ${i+1}`, dx*w+4, dy*h+18);
                    this.ctx.restore();
                }
            };
            this.crops.forEach((c, i) => strokeRect(c, i));
            
            // 正在拖拽的临时框用白色
            if (this.tempCrop) {
                this.ctx.strokeStyle = "#FFFFFF";
                strokeRect(this.tempCrop, this.crops.length);
            }
            this.ctx.setLineDash([]);
        }

        // 5. 绘制标记点 (最上层)
        const scale = w / 512.0;
        this.markers.forEach((p, i) => {
            const pSize = (p.size || 30) * scale;
            grsaiDrawTeardrop(this.ctx, p.x * w, p.y * h, pSize, p.color, String(i + 1), false);
        });
    }

    save() {
        const combinedAnnotations = [...this.markers, ...this.brushes, ...this.shapes];
        if (this.onSave) this.onSave({ crops: this.crops, annotations: combinedAnnotations, note: this.textarea.value });
        this.close();
    }
    close() {
        window.removeEventListener("mousemove", this.onMouseMove); window.removeEventListener("mouseup", this.onMouseUp);
        if(this.overlay.parentNode) this.overlay.parentNode.removeChild(this.overlay);
    }
}

// ========================================================
// 4. 注册扩展 (保持原逻辑)
// ========================================================
app.registerExtension({
    name: "GRSai.SliceFilter",
    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name === "GrsaiSliceFilterNode") {
            const onNodeCreated = nodeType.prototype.onNodeCreated;
            nodeType.prototype.onNodeCreated = function () {
                const r = onNodeCreated ? onNodeCreated.apply(this, arguments) : undefined;
                ["removed_indices", "notes_data", "annotations_data", "sorted_keys_json", "crops_data"].forEach(n => { const w = this.widgets?.find(x => x.name === n); if (w) { w.hidden = true; w.computeSize = () => [0, -4]; } });
                this.domElement = document.createElement("div"); this.domElement.style.background = "#1e1e1e";
                this.addCustomWidget({ name: "FILTER_UI", type: "DOM_HOLDER", computeSize: () => [600, 400], draw: () => {} });
                document.body.appendChild(this.domElement);
                this.currentImages = []; this.removedSet = new Set(); this.notes = {}; this.annotations = {}; this.crops = {}; this.selectedAnnotationIndex = {}; 
                this.onRemoved = () => { if (this.domElement) this.domElement.remove(); };
                return r;
            };
            const onDrawForeground = nodeType.prototype.onDrawForeground;
            nodeType.prototype.onDrawForeground = function(ctx) {
                if (onDrawForeground) onDrawForeground.apply(this, arguments);
                if (this.flags.collapsed) { this.domElement.style.display = "none"; return; }
                this.domElement.style.display = "flex"; this.domElement.style.flexDirection = "column"; 
                const scale = app.canvas.ds.scale; const offset = app.canvas.ds.offset;
                let widgetY = 60; const wObj = this.widgets?.find(w => w.name === "FILTER_UI"); if (wObj && wObj.last_y) widgetY = wObj.last_y;
                const absX = (this.pos[0] + offset[0]) * scale; const absY = (this.pos[1] + offset[1]) * scale + ((widgetY + 20) * scale);
                this.domElement.style.left = absX + "px"; this.domElement.style.top = absY + "px";
                this.domElement.style.width = this.size[0] + "px"; this.domElement.style.height = (this.size[1] - widgetY - 30) + "px";
                this.domElement.style.transformOrigin = "0 0"; this.domElement.style.transform = `scale(${scale})`;
                this.domElement.style.position = "absolute"; this.domElement.style.zIndex = 100;
            };
            const onExecuted = nodeType.prototype.onExecuted;
            nodeType.prototype.onExecuted = function(message) { if (onExecuted) onExecuted.apply(this, arguments); if (message && message.slice_images) this.renderGallery(message.slice_images[0]); };
            nodeType.prototype.syncWidgets = function() {
                const wRem = this.widgets?.find(w => w.name === "removed_indices"); if (wRem) wRem.value = JSON.stringify(Array.from(this.removedSet).map(String));
                const wNote = this.widgets?.find(w => w.name === "notes_data"); if (wNote) wNote.value = JSON.stringify(this.notes);
                const wAnno = this.widgets?.find(w => w.name === "annotations_data"); if (wAnno) wAnno.value = JSON.stringify(this.annotations);
                const sortedKeys = this.currentImages.map(img => String(img.index));
                const wSort = this.widgets?.find(w => w.name === "sorted_keys_json"); if(wSort) wSort.value = JSON.stringify(sortedKeys);
                const wCrops = this.widgets?.find(w => w.name === "crops_data"); if(wCrops) wCrops.value = JSON.stringify(this.crops);
            };
            nodeType.prototype.renderGallery = function(images) {
                this.domElement.innerHTML = ""; this.currentImages = images;
                const toolbar = document.createElement("div"); toolbar.className = "grsai-filter-toolbar";
                toolbar.innerHTML = "<span style='color:#666'>💡 提示：双击图片或点击编辑按钮可进入全屏标记/裁剪/涂鸦模式</span>";
                this.domElement.appendChild(toolbar);
                const container = document.createElement("div"); container.className = "grsai-filter-container"; this.domElement.appendChild(container);
                if (!images || images.length === 0) { container.textContent = "暂无数据"; return; }

                images.forEach((imgData, arrayIndex) => {
                    const idx = String(imgData.index);
                    const url = api.apiURL(`/view?filename=${imgData.filename}&type=${imgData.type}&subfolder=${imgData.subfolder}`);
                    const isVideo = /\.(mp4|webm|mov|avi|mkv)$/i.test(imgData.filename);
                    const item = document.createElement("div"); item.className = "grsai-filter-item"; if (this.removedSet.has(idx)) item.classList.add("removed");
                    item.draggable = true; item.dataset.index = arrayIndex; 
                    item.ondragstart = (e) => { if(e.target.tagName === "INPUT") { e.preventDefault(); return; } e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('grsai/sort-index', arrayIndex); item.classList.add('sort-dragging'); };
                    item.ondragend = () => { item.classList.remove('sort-dragging'); document.querySelectorAll('.grsai-filter-item').forEach(el => el.classList.remove('drag-over')); };
                    item.ondragover = (e) => { if (e.dataTransfer.types.includes('grsai/sort-index')) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; item.classList.add('drag-over'); } };
                    item.ondragleave = () => { item.classList.remove('drag-over'); };
                    item.ondrop = (e) => { const rawIndex = e.dataTransfer.getData('grsai/sort-index'); if (rawIndex) { e.preventDefault(); e.stopPropagation(); const fromIndex = parseInt(rawIndex); if (fromIndex !== arrayIndex) { const movedItem = this.currentImages.splice(fromIndex, 1)[0]; this.currentImages.splice(arrayIndex, 0, movedItem); this.renderGallery(this.currentImages); this.syncWidgets(); } } };

                    const mediaWrapper = document.createElement("div"); mediaWrapper.className = "grsai-media-wrapper";
                    let mediaEl; if (isVideo) { mediaEl = document.createElement("video"); mediaEl.src = url; mediaEl.muted=true; mediaEl.loop=true; mediaEl.autoplay=true; mediaWrapper.innerHTML += `<div class="grsai-video-badge">VIDEO</div>`; } else { mediaEl = document.createElement("img"); mediaEl.src = url; mediaEl.onload = () => redraw(); }
                    mediaEl.className = "grsai-media-content draggable-source"; mediaEl.draggable = true;
                    
                    mediaEl.ondragstart = (e) => { 
                        e.stopPropagation(); e.dataTransfer.effectAllowed = 'copy'; 
                        const rect = mediaWrapper.getBoundingClientRect(); 
                        let imgW = 0, imgH = 0; if (!isVideo && mediaEl.naturalWidth) { imgW = mediaEl.naturalWidth; imgH = mediaEl.naturalHeight; } else if (isVideo && mediaEl.videoWidth) { imgW = mediaEl.videoWidth; imgH = mediaEl.videoHeight; } 
                        const renderRect = getRenderRect(rect.width, rect.height, imgW, imgH); 
                        const mouseX = e.clientX - rect.left; const mouseY = e.clientY - rect.top; 
                        const normX = (mouseX - renderRect.x) / renderRect.w; const normY = (mouseY - renderRect.y) / renderRect.h; 
                        let cropTarget = null; 
                        if(this.crops[idx] && this.crops[idx].length > 0) { 
                            for(let i=this.crops[idx].length-1; i>=0; i--) { 
                                const c = this.crops[idx][i]; let cx=c.x, cy=c.y, cw=c.w, ch=c.h; 
                                if(cw<0){cx+=cw;cw=Math.abs(cw);} if(ch<0){cy+=ch;ch=Math.abs(ch);} 
                                if(normX >= cx && normX <= cx+cw && normY >= cy && normY <= cy+ch) { cropTarget = c; break; } 
                            } 
                        } 
                        const dragPayload = { ...imgData, source_path: imgData.source_path, annotations: this.annotations[idx] || [], markerSize: GR_MARKER_SIZE, note: this.notes[idx] || "", cropTarget: cropTarget }; 
                        e.dataTransfer.setData("text/grsai-slice-data", JSON.stringify(dragPayload)); 
                        item.classList.add('sort-dragging'); 
                    };
                    mediaEl.ondragend = () => { item.classList.remove('sort-dragging'); };
                    mediaWrapper.ondblclick = (e) => { e.stopPropagation(); openEditor(); };
                    
                    const canvas = document.createElement("canvas"); canvas.className = "grsai-annotation-canvas";
                    const label = document.createElement("div"); label.className = "grsai-filter-label"; label.innerText = `#${idx}`;
                    const btnGroup = document.createElement("div"); btnGroup.className = "grsai-btn-group";
                    const editBtn = document.createElement("div"); editBtn.className = "grsai-icon-btn grsai-crop-btn"; editBtn.innerHTML = "✏️";
                    const openEditor = () => { let targetUrl = url; if (imgData.video_filename) targetUrl = api.apiURL(`/view?filename=${imgData.video_filename}&type=${imgData.type}&subfolder=${imgData.subfolder}`); new GrsaiFullEditor(targetUrl, { annotations: this.annotations[idx]||[], crops: this.crops[idx]||[], note: this.notes[idx]||"" }, (newData) => { this.annotations[idx] = newData.annotations; this.crops[idx] = newData.crops; this.notes[idx] = newData.note; this.syncWidgets(); this.renderGallery(this.currentImages); }, () => {}); };
                    editBtn.onclick = (e) => { e.stopPropagation(); openEditor(); };
                    const delBtn = document.createElement("div"); delBtn.className = "grsai-icon-btn grsai-delete-btn"; delBtn.innerText = "×"; delBtn.onclick = (e) => { e.stopPropagation(); this.toggleImage(idx, item); };
                    btnGroup.append(editBtn, delBtn);
                    const resBtn = document.createElement("div"); resBtn.className = "grsai-restore-btn"; resBtn.innerText = "♻️ 恢复"; resBtn.onclick = (e) => { e.stopPropagation(); this.toggleImage(idx, item); };
                    mediaWrapper.append(mediaEl, canvas, label, btnGroup, resBtn); item.appendChild(mediaWrapper);
                    const input = document.createElement("input"); input.className = "grsai-item-input"; input.placeholder = "备注..."; input.value = this.notes[idx] || "";
                    input.oninput = (e) => { this.notes[idx] = e.target.value; this.syncWidgets(); }; input.onmousedown = (e) => e.stopPropagation();
                    const footer = document.createElement("div"); footer.className = "grsai-item-footer"; footer.appendChild(input);
                    item.appendChild(footer); container.appendChild(item);
                    
                    // [替换 renderGallery 内部的 const redraw]
                    const redraw = () => {
                        if(!mediaWrapper.isConnected) return; 
                        const r = mediaWrapper.getBoundingClientRect(); 
                        if (r.width === 0) return; 
                        if (canvas.width !== r.width) { canvas.width = r.width; canvas.height = r.height; } 
                        const ctx = canvas.getContext("2d"); ctx.clearRect(0, 0, canvas.width, canvas.height);
                        
                        let imgW = 0, imgH = 0; 
                        if (!isVideo && mediaEl.naturalWidth) { imgW = mediaEl.naturalWidth; imgH = mediaEl.naturalHeight; } 
                        else if (isVideo && mediaEl.videoWidth) { imgW = mediaEl.videoWidth; imgH = mediaEl.videoHeight; } 
                        const renderRect = getRenderRect(r.width, r.height, imgW, imgH);
                        
                        // 1. 绘制涂鸦 (底层)
                        if (this.annotations[idx]) {
                            const scale = r.width / 512.0;
                            this.annotations[idx].filter(a => a.type === 'shape').forEach(s => { ctx.save(); ctx.translate(renderRect.x, renderRect.y); grsaiDrawShape(ctx, s, renderRect.w, renderRect.h); ctx.restore(); });
                            this.annotations[idx].filter(a => a.type === 'brush').forEach(a => { ctx.save(); ctx.translate(renderRect.x, renderRect.y); grsaiDrawBrush(ctx, a.points, a.size * scale, a.color, renderRect.w, renderRect.h); ctx.restore(); });
                        }
                        
                        // 2. 绘制裁剪框 (多色轮循)
                        const cropColors = ["#FF0000", "#00FF00", "#0088FF", "#FFFF00", "#FF00FF", "#00FFFF"];
                        if (this.crops[idx] && this.crops[idx].length > 0) { 
                            ctx.lineWidth = 2; 
                            ctx.setLineDash([4, 2]); 
                            this.crops[idx].forEach((c, i) => { 
                                const color = cropColors[i % cropColors.length];
                                ctx.strokeStyle = color;
                                ctx.fillStyle = color;
                                
                                let cx=c.x, cy=c.y, cw=c.w, ch=c.h; 
                                if(cw<0){cx+=cw;cw=Math.abs(cw);} if(ch<0){cy+=ch;ch=Math.abs(ch);} 
                                const dx = renderRect.x + cx*renderRect.w;
                                const dy = renderRect.y + cy*renderRect.h;
                                
                                ctx.strokeRect(dx, dy, cw*renderRect.w, ch*renderRect.h); 
                                
                                // 绘制序号背景和文字
                                ctx.font="bold 11px sans-serif";
                                ctx.fillText(String(i+1), dx + 3, dy + 12);
                            }); 
                            ctx.setLineDash([]); 
                        }
                        
                        // 3. 绘制标记点
                        if (this.annotations[idx]) { 
                            const scale = r.width / 512.0; 
                            let mIdx = 1; 
                            this.annotations[idx].forEach(p => { 
                                if (!p.type || p.type === 'point') { 
                                    const pSize = (p.size || 30) * scale; 
                                    const drawX = renderRect.x + p.x * renderRect.w; 
                                    const drawY = renderRect.y + p.y * renderRect.h; 
                                    // 检查是否被选中 (高亮)
                                    const isSel = (this.selectedAnnotationIndex && this.selectedAnnotationIndex[idx] === (mIdx-1));
                                    grsaiDrawTeardrop(ctx, drawX, drawY, pSize, p.color, String(mIdx++), isSel); 
                                } 
                            }); 
                        }
                    };
                    const ro = new ResizeObserver(() => requestAnimationFrame(redraw)); ro.observe(mediaWrapper); if(mediaEl.tagName==='IMG') mediaEl.onload=redraw; else mediaEl.onloadedmetadata=redraw; canvas.style.pointerEvents = 'none'; 
                });
            };
            nodeType.prototype.toggleImage = function(idx, domItem) { if (this.removedSet.has(idx)) { this.removedSet.delete(idx); domItem.classList.remove("removed"); } else { this.removedSet.add(idx); domItem.classList.add("removed"); } this.syncWidgets(); };
        }
    }
});