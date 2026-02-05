import { app } from "../../scripts/app.js";

// =========================================================
// CSS 样式定义：Gemini 深度思考适配 + VS Code 风格
// =========================================================
const grsaiStyle = `
<style>
    /* === 容器 === */
    .grsai-chat-container {
        background-color: #1e1e1e; /* VS Code 编辑器背景色 */
        color: #d4d4d4;
        font-family: 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
        font-size: 13px;
        line-height: 1.6;
        padding: 16px; 
        box-sizing: border-box;
        height: 100%;
        overflow-y: auto;
        border: 1px solid #333; 
        border-radius: 6px;
        user-select: text !important; 
        -webkit-user-select: text !important;
        cursor: text;
    }
    
    .grsai-chat-container * {
        user-select: text !important;
        -webkit-user-select: text !important;
    }

    /* 滚动条 */
    .grsai-chat-container::-webkit-scrollbar { width: 8px; height: 8px; }
    .grsai-chat-container::-webkit-scrollbar-track { background: #1e1e1e; }
    .grsai-chat-container::-webkit-scrollbar-thumb { background-color: #444; border-radius: 4px; }
    .grsai-chat-container::-webkit-scrollbar-thumb:hover { background-color: #555; }

    /* 标题 */
    .grsai-heading {
        color: #569cd6; /* VSCode 蓝色 */
        font-weight: bold; font-size: 15px;
        margin-top: 16px; margin-bottom: 8px; display: block;
        border-bottom: 1px solid #333; padding-bottom: 4px;
    }
    
    /* === 思考过程 (Gemini Thinking) === */
    .grsai-think-box {
        background-color: #252526; 
        border-left: 3px solid #9cdcfe; /* 思考色 */
        margin: 8px 0 16px 0; 
        border-radius: 4px; 
        overflow: hidden;
        box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    }
    .grsai-think-summary {
        padding: 6px 12px; cursor: pointer; font-size: 12px; color: #9cdcfe;
        background-color: #2d2d2d; font-weight: 600; user-select: none !important;
        display: flex; align-items: center; outline: none;
        transition: background-color 0.2s;
    }
    .grsai-think-summary:hover { background-color: #333; }
    .grsai-think-summary::before {
        content: "💡"; display: inline-block; margin-right: 8px; font-size: 12px;
    }
    .grsai-think-summary::after {
        content: "深度思考过程 (点击展开)"; margin-left: 5px; opacity: 0.8;
    }
    details[open] .grsai-think-summary::after { content: "深度思考过程"; }
    
    .grsai-think-content {
        padding: 12px; font-size: 12px; color: #cccccc;
        border-top: 1px solid #333; white-space: pre-wrap;
        font-family: 'Consolas', monospace; opacity: 0.9;
        background-color: #1e1e1e;
    }

    /* === 代码块 (VS Code 风格) === */
    details.grsai-code-wrapper {
        position: relative; background-color: #1e1e1e; border-radius: 6px;
        margin: 12px 0; border: 1px solid #333; overflow: hidden;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
    }
    summary.grsai-code-header {
        display: flex; justify-content: space-between; align-items: center;
        padding: 6px 12px; background-color: #252526; border-bottom: 1px solid #1e1e1e;
        font-family: 'Segoe UI', sans-serif; cursor: pointer; list-style: none; user-select: none !important;
    }
    summary.grsai-code-header::-webkit-details-marker { display: none; }
    
    .grsai-lang-label { font-size: 11px; color: #cccccc; font-weight: bold; text-transform: uppercase; }
    
    .grsai-copy-btn {
        background-color: #333; border: 1px solid #444; color: #eee;
        padding: 3px 10px; font-size: 11px; border-radius: 3px; cursor: pointer; 
        transition: all 0.2s; margin-left: auto; user-select: none !important;
    }
    .grsai-copy-btn:hover { background-color: #0e639c; border-color: #0e639c; }
    .grsai-copy-btn:active { transform: translateY(1px); }
    
    .grsai-code-content {
        padding: 12px; margin: 0; overflow-x: auto;
        font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
        font-size: 13px; line-height: 1.5; color: #d4d4d4; background-color: #1e1e1e;
    }

    /* === 聊天气泡布局 === */
    .grsai-history-entry { margin-bottom: 20px; width: 100%; clear: both; }
    
    /* 气泡本体 */
    .bubble-box {
        max-width: 85%; padding: 8px 14px; border-radius: 12px; font-size: 13px; line-height: 1.4; 
        position: relative; box-shadow: 0 1px 3px rgba(0,0,0,0.3); 
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        cursor: pointer; transition: transform 0.1s;
    }
    .bubble-box:active { transform: scale(0.99); }

    /* 用户气泡 */
    .bubble-user { 
        background-color: #2b5c2e; /* 深绿色，护眼 */
        color: #fff;            
        border: 1px solid #367039;
        margin-left: auto; /* 右对齐 */
        border-bottom-right-radius: 2px;
    }
    
    /* AI 气泡 */
    .bubble-assistant { 
        background-color: #333333; 
        color: #fff;            
        border: 1px solid #444;
        margin-right: auto; /* 左对齐 */
        border-bottom-left-radius: 2px; 
    }

    /* 展开后的内容框 */
    .history-content-box {
        padding: 14px; border-radius: 8px; margin-top: 8px; white-space: pre-wrap; 
        animation: fadeIn 0.3s ease; border: 1px solid #333;
        background-color: #252526;
    }

    @keyframes fadeIn { from { opacity: 0; transform: translateY(-5px); } to { opacity: 1; transform: translateY(0); } }

    .role-label { font-size: 11px; margin-bottom: 4px; opacity: 0.5; padding: 0 4px; font-weight: bold; }
    .label-right { text-align: right; }
    .label-left { text-align: left; }
    
    /* 语法高亮 */
    .hl-keyword { color: #569cd6; font-weight: bold; } /* 蓝 */
    .hl-string { color: #ce9178; } /* 橙红 */
    .hl-comment { color: #6a9955; font-style: italic; } /* 绿 */
    .hl-function { color: #dcdcaa; } /* 黄 */
    .hl-number { color: #b5cea8; } /* 浅绿 */
    .hl-control { color: #c586c0; } /* 紫 */
    
    .grsai-inline-code { 
        background-color: #3c3c3c; 
        color: #e0e0e0; 
        padding: 2px 5px; 
        border-radius: 4px; 
        font-family: monospace;
        border: 1px solid #444;
    }
</style>
`;

document.head.insertAdjacentHTML("beforeend", grsaiStyle);

// === 工具函数 ===
function escapeHtml(text) {
    if (!text) return "";
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

function cleanTextForPreview(text) {
    if (!text) return "";
    // 移除思考标签内容用于预览
    text = text.replace(/<think>[\s\S]*?<\/think>/gi, "[深度思考...]");
    text = text.replace(/###/g, "");
    text = text.replace(/\*\*/g, "");
    text = text.replace(/`/g, "");
    text = text.replace(/<br\s*\/?>/gi, " ");
    text = text.replace(/<\/?[^>]+(>|$)/g, "");
    text = text.replace(/\[.*?\]/g, ""); 
    text = text.trim();
    if (text.length > 40) {
        return text.substring(0, 40) + "...";
    }
    return text;
}

function highlightSyntax(code) {
    const comments = [];
    const strings = [];
    code = code.replace(/(#.*$|\/\/.*$)/gm, (match) => { comments.push(match); return `__COM_${comments.length - 1}__`; });
    code = code.replace(/(".*?"|'.*?'|`.*?`)/g, (match) => { strings.push(match); return `__STR_${strings.length - 1}__`; });
    
    const keywords = /\b(import|from|class|def|return|lambda|global|nonlocal|pass|raise|yield|with|as|assert|del|const|let|var|function)\b/g;
    const controls = /\b(if|else|elif|while|for|in|try|except|finally|break|continue|switch|case|default)\b/g;
    const booleans = /\b(True|False|None|true|false|null|undefined)\b/g;
    
    code = code.replace(keywords, '<span class="hl-keyword">$1</span>');
    code = code.replace(controls, '<span class="hl-control">$1</span>');
    code = code.replace(booleans, '<span class="hl-keyword">$1</span>');
    code = code.replace(/\b([a-zA-Z_][a-zA-Z0-9_]*)(?=\()/g, '<span class="hl-function">$1</span>');
    code = code.replace(/\b(\d+)\b/g, '<span class="hl-number">$1</span>');

    code = code.replace(/__STR_(\d+)__/g, (_, id) => `<span class="hl-string">${escapeHtml(strings[id])}</span>`);
    code = code.replace(/__COM_(\d+)__/g, (_, id) => `<span class="hl-comment">${escapeHtml(comments[id])}</span>`);
    return code;
}

function parseMarkdown(text) {
    if (text === null || text === undefined) text = "";

    const codeBlocks = [];
    text = text.replace(/```(\w+)?\n([\s\S]*?)\n```/g, function(match, lang, code) {
        const id = `__CODE_BLOCK_${codeBlocks.length}__`;
        codeBlocks.push({ lang: lang || "TEXT", code: code });
        return id;
    });

    const thinkBlocks = [];
    text = text.replace(/<think>([\s\S]*?)<\/think>/gi, function(match, content) {
        const id = `__THINK_BLOCK_${thinkBlocks.length}__`;
        thinkBlocks.push({ content: content.trim() });
        return id;
    });

    text = escapeHtml(text);

    text = text.replace(/__THINK_BLOCK_(\d+)__/g, (match, id) => {
        const block = thinkBlocks[id];
        let content = escapeHtml(block.content).replace(/\n/g, "<br>");
        return `<details class="grsai-think-box"><summary class="grsai-think-summary"></summary><div class="grsai-think-content">${content}</div></details>`;
    });

    text = text.replace(/__CODE_BLOCK_(\d+)__/g, (match, id) => {
        const block = codeBlocks[id];
        const rawCode = block.code;
        const highlightedCode = highlightSyntax(escapeHtml(rawCode));
        const safeCode = encodeURIComponent(rawCode);
        return `
        <details class="grsai-code-wrapper" open>
            <summary class="grsai-code-header">
                <span class="grsai-lang-label">${escapeHtml(block.lang)}</span>
                <button class="grsai-copy-btn" onclick="event.preventDefault(); event.stopPropagation(); navigator.clipboard.writeText(decodeURIComponent('${safeCode}'))">复制代码</button>
            </summary>
            <pre class="grsai-code-content"><code>${highlightedCode}</code></pre>
        </details>`;
    });

    text = text.replace(/(?:^|\n)(#{1,6})\s*(.*?)(\n|$)/g, '<br><span class="grsai-heading">$2</span>');
    text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/`([^`]+)`/g, '<span class="grsai-inline-code">$1</span>');
    text = text.replace(/\n/g, "<br>");

    return text;
}

function extractContentText(content) {
    if (typeof content === "string") return content;
    if (Array.isArray(content)) {
        let text = "";
        content.forEach(part => {
            if (part.type === "text") text += part.text;
            if (part.type === "image_url") text += "\n[图片已发送]";
        });
        return text;
    }
    return JSON.stringify(content);
}

// =========================================================
// 注册逻辑 (Widget Setup)
// =========================================================

function setupDisplayWidget(nodeType, parserFunc, baseTopPadding = 70, isSplitMode = false) {
    const onNodeCreated = nodeType.prototype.onNodeCreated;
    nodeType.prototype.onNodeCreated = function() {
        const r = onNodeCreated ? onNodeCreated.apply(this, arguments) : undefined;
        
        const widget = {
            type: "HTML_DISPLAY",
            name: "grsai_display",
            value: "",
            draw: function(ctx, node, widget_width, y, widget_height) {},
            computeSize: function(width) { return [width, 50]; } 
        };

        if (this.widgets) {
            const inputsToHide = ["text", "chat_history", "text_input"];
            inputsToHide.forEach(name => {
                const idx = this.widgets.findIndex(w => w.name === name);
                if (idx !== -1) {
                    this.widgets[idx].type = "converted-widget";
                    this.widgets[idx].computeSize = () => [0, -4];
                    this.widgets[idx].hidden = true;
                }
            });
        }
        this.addCustomWidget(widget);

        this.div = document.createElement("div");
        this.div.style.position = "absolute";
        this.div.style.display = "none"; 
        this.div.style.zIndex = "888"; 
        this.div.style.backgroundColor = "transparent"; 
        this.div.style.pointerEvents = "auto"; 
        this.div.style.userSelect = "text"; 
        
        const stopProp = (e) => { e.stopPropagation(); };
        this.div.addEventListener("pointerdown", stopProp);
        this.div.addEventListener("mousedown", stopProp);
        this.div.addEventListener("mouseup", stopProp);
        this.div.addEventListener("click", stopProp);
        this.div.addEventListener("wheel", (e) => { e.stopPropagation(); }, { passive: false });

        document.body.appendChild(this.div);

        const self = this;
        const onRemove = this.onRemoved;
        this.onRemoved = function() {
            if (self.div) self.div.remove();
            if (onRemove) onRemove.apply(this, arguments);
        };
        return r;
    };

    const onDrawForeground = nodeType.prototype.onDrawForeground;
    nodeType.prototype.onDrawForeground = function(ctx) {
        if (onDrawForeground) onDrawForeground.apply(this, arguments);
        if (!this.div) return;
        
        if (this.flags.collapsed) {
            this.div.style.display = "none";
            return;
        }
        if (!document.body.contains(this.div)) document.body.appendChild(this.div);

        const widget = this.widgets && this.widgets.find(w => w.name === "grsai_display");
        if (!widget) return;

        const scale = app.canvas.ds.scale;
        const offset = app.canvas.ds.offset;
        
        const absX = (this.pos[0] + offset[0]) * scale;
        const absY = (this.pos[1] + offset[1]) * scale;
        
        const sideMargin = 10; 
        const bottomMargin = 15;
        const shiftX = sideMargin * scale;
        const shiftY = baseTopPadding * scale;
        
        this.div.style.display = "block";
        this.div.style.left = (absX + shiftX) + "px";
        this.div.style.top = (absY + shiftY) + "px";
        
        let contentWidth = isSplitMode ? (this.size[0] * 0.65) - (sideMargin * 2) : this.size[0] - (sideMargin * 2);
        const contentHeight = this.size[1] - baseTopPadding - bottomMargin;

        this.div.style.width = Math.max(0, contentWidth) + "px";
        this.div.style.height = Math.max(0, contentHeight) + "px";
        this.div.style.transformOrigin = "top left";
        this.div.style.transform = `scale(${scale})`;
        
        const content = widget.value || "";
        if (this.div.dataset.content !== content) {
            this.div.innerHTML = parserFunc(content);
            this.div.dataset.content = content;
        }
    };
}

function parseMarkdownHTML(text) {
    return `<div class="grsai-chat-container">${parseMarkdown(text)}</div>`;
}

function parseHistoryHTML(jsonStr) {
    if (!jsonStr) return `<div class="grsai-chat-container" style="color:#666; text-align:center; padding-top:20px;">暂无记录</div>`;
    
    let history = [];
    try { history = JSON.parse(jsonStr); } catch (e) { return `<div class="grsai-chat-container">解析失败</div>`; }

    if (!Array.isArray(history) || history.length === 0) {
        return `<div class="grsai-chat-container" style="color:#666; text-align:center; padding-top:20px;">暂无历史</div>`;
    }

    let html = `<div class="grsai-chat-container">`;

    history.forEach((msg, index) => {
        const role = msg.role;
        const rawContent = extractContentText(msg.content);
        const summaryText = cleanTextForPreview(rawContent);
        const fullContentHtml = parseMarkdown(rawContent);
        const isUser = role === "user";
        
        let roleName = isUser ? "我 (User)" : (msg.model || "Gemini");
        const bubbleClass = isUser ? "bubble-user" : "bubble-assistant";
        const labelAlign = isUser ? "label-right" : "label-left";

        html += `
        <div class="grsai-history-entry">
            <div class="role-label ${labelAlign}">${roleName}</div>
            <details class="grsai-history-details">
                <summary style="list-style:none; outline:none; display:flex; justify-content:${isUser?'flex-end':'flex-start'}">
                    <div class="bubble-box ${bubbleClass}">
                        ${escapeHtml(summaryText) || "..."}
                    </div>
                </summary>
                <div class="history-content-box">
                    ${fullContentHtml}
                </div>
            </details>
        </div>`;
    });

    html += `</div>`;
    return html;
}

function parseCodeListHTML(jsonStr) {
    if (!jsonStr) return `<div class="grsai-chat-container" style="color:#666; text-align:center;">暂无代码</div>`;
    let codes = [];
    try { codes = JSON.parse(jsonStr); } catch (e) { return `<div class="grsai-chat-container">JSON Error</div>`; }

    if (codes.length === 0) return `<div class="grsai-chat-container" style="text-align:center;">无代码</div>`;

    let html = `<div class="grsai-chat-container">`;
    html += `<span class="grsai-heading" style="color:#569cd6; font-size:12px;">提取结果 (${codes.length})</span>`;

    codes.forEach((rawCode, index) => {
        const safeCode = encodeURIComponent(rawCode);
        const highlightedCode = highlightSyntax(escapeHtml(rawCode));
        html += `
        <details class="grsai-code-wrapper" open>
            <summary class="grsai-code-header">
                <span class="grsai-lang-label">片段 ${index + 1}</span>
                <button class="grsai-copy-btn" onclick="event.preventDefault(); event.stopPropagation(); navigator.clipboard.writeText(decodeURIComponent('${safeCode}'))">复制</button>
            </summary>
            <pre class="grsai-code-content"><code>${highlightedCode}</code></pre>
        </details>`;
    });
    html += `</div>`;
    return html;
}

// 注册节点
app.registerExtension({
    name: "GRSai.ShowText",
    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name === "GRSaiShowTextNode") {
            const onExecuted = nodeType.prototype.onExecuted;
            nodeType.prototype.onExecuted = function(message) {
                onExecuted?.apply(this, arguments);
                if (message?.formatted_text && this.widgets) {
                    const widget = this.widgets.find(w => w.name === "grsai_display");
                    if (widget) { widget.value = message.formatted_text[0]; this.setDirtyCanvas(true, true); }
                }
            };
            setupDisplayWidget(nodeType, parseMarkdownHTML, 70, false); 
        }
    }
});

app.registerExtension({
    name: "GRSai.ChatHistory",
    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name === "GRSaiChatHistoryNode") {
            const onExecuted = nodeType.prototype.onExecuted;
            nodeType.prototype.onExecuted = function(message) {
                onExecuted?.apply(this, arguments);
                if (message?.clear_flag?.[0]) {
                    const w = this.widgets.find(w => w.name === "clear_prev_history");
                    if (w) w.value = false;
                }
                // 监听后端发来的历史数据
                if (message?.history_data) {
                    const widget = this.widgets.find(w => w.name === "grsai_display");
                    if (widget) { widget.value = message.history_data[0]; this.setDirtyCanvas(true, true); }
                }
            };
            setupDisplayWidget(nodeType, parseHistoryHTML, 100, false); 
        }
    }
});

// Chat Node 复位逻辑 (修复版：增加50ms延时，确保UI刷新)
app.registerExtension({
    name: "GRSai.ChatNodeReset",
    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name === "GRSaiChatNode") {
            const onExecuted = nodeType.prototype.onExecuted;
            nodeType.prototype.onExecuted = function(message) {
                onExecuted?.apply(this, arguments);
                
                // 监听后端发来的复位信号
                if (message?.reset_clear?.[0]) {
                    // 使用 setTimeout 确保在下一帧执行，避免被 LiteGraph 的默认刷新覆盖
                    setTimeout(() => {
                        const w = this.widgets.find(w => w.name === "clear_memory");
                        if (w) { 
                            w.value = false; // 强制设为关闭 (False)
                            this.setDirtyCanvas(true, true); // 强制重绘
                        }
                    }, 50); 
                }
            };
        }
    }
});

// Chat Node 复位逻辑 (修复版：增加延时)
app.registerExtension({
    name: "GRSai.ChatNodeReset",
    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name === "GRSaiChatNode") {
            const onExecuted = nodeType.prototype.onExecuted;
            nodeType.prototype.onExecuted = function(message) {
                onExecuted?.apply(this, arguments);
                if (message?.reset_clear?.[0]) {
                    // 使用 setTimeout 确保在下一帧执行，避免并发问题
                    setTimeout(() => {
                        const w = this.widgets.find(w => w.name === "clear_memory");
                        if (w) { w.value = false; this.setDirtyCanvas(true, true); }
                    }, 50);
                }
            };
        }
    }
});