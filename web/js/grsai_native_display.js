import { app } from "../../scripts/app.js";

// =========================================================
// GRSai 原生文本显示 (修复版：修正控件名称匹配问题)
// =========================================================

app.registerExtension({
    name: "GRSai.ShowTextNative",
    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name === "GRSaiShowTextNativeNode") {
            
            const onExecuted = nodeType.prototype.onExecuted;
            nodeType.prototype.onExecuted = function(message) {
                onExecuted?.apply(this, arguments);

                // 监听后端发来的 text 数据
                if (message && message.text) {
                    const newText = message.text[0];
                    
                    // === 关键修改 ===
                    // Python 里定义的是 "text_widget"，这里必须找这个名字
                    const widget = this.widgets.find(w => w.name === "text_widget");
                    
                    if (widget) {
                        widget.value = newText;
                        
                        // 兼容某些 DOM 渲染情况
                        if (widget.inputEl) {
                            widget.inputEl.value = newText;
                        }

                        // 强制刷新画布
                        this.setDirtyCanvas(true, true); 
                    }
                }
            };
        }
    }
});