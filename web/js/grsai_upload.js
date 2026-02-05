import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

app.registerExtension({
    name: "GRSai.UploadHelpers",
    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        
        // ========================================================
        // 场景 1: 文件加载器 (上传文件)
        // ========================================================
        if (nodeData.name === "GRSaiFileLoaderNode") {
            const onNodeCreated = nodeType.prototype.onNodeCreated;
            
            nodeType.prototype.onNodeCreated = function () {
                const r = onNodeCreated ? onNodeCreated.apply(this, arguments) : undefined;

                const widgetIndex = this.widgets.findIndex((w) => w.name === "file_name");
                
                const uploadWidget = this.addWidget("button", "upload", "📄 上传文件", () => {
                    const fileInput = document.createElement("input");
                    Object.assign(fileInput, {
                        type: "file",
                        accept: ".txt,.py,.js,.json,.md,.csv,.log,.ini,.yml,.yaml", 
                        style: "display: none",
                        onchange: async () => {
                            const file = fileInput.files[0];
                            if (file) {
                                try {
                                    const body = new FormData();
                                    body.append("image", file); 
                                    body.append("overwrite", "true");

                                    const resp = await api.fetchApi("/upload/image", {
                                        method: "POST",
                                        body,
                                    });

                                    if (resp.status === 200) {
                                        const data = await resp.json();
                                        const filename = data.name;

                                        if (widgetIndex !== -1) {
                                            const widget = this.widgets[widgetIndex];
                                            widget.value = filename;
                                            if (widget.options && widget.options.values) {
                                                if (!widget.options.values.includes(filename)) {
                                                    widget.options.values.push(filename);
                                                }
                                            }
                                        }
                                    } else {
                                        alert("Upload failed: " + resp.statusText);
                                    }
                                } catch (error) {
                                    alert("Upload error: " + error);
                                }
                            }
                        },
                    });
                    document.body.appendChild(fileInput);
                    fileInput.click();
                    document.body.removeChild(fileInput);
                });
                return r;
            };
        }

        // ========================================================
        // 场景 2: 筛选图保存器 (选择文件夹)
        // ========================================================
        if (nodeData.name === "GrsaiSaverNode") {
            const onNodeCreated = nodeType.prototype.onNodeCreated;
            
            nodeType.prototype.onNodeCreated = function () {
                const r = onNodeCreated ? onNodeCreated.apply(this, arguments) : undefined;

                // 找到 save_path 控件
                const pathWidget = this.widgets.find((w) => w.name === "save_path");
                
                // 添加选择按钮
                // 注意：webkitdirectory 允许选择文件夹，但浏览器出于安全考虑，
                // 通常只返回文件夹内的文件列表，而不直接返回绝对路径。
                // 这里的逻辑是：通过上传一个"假"操作来获取路径，或者提示用户复制路径。
                // 
                // ⚠️ 修正：由于浏览器的安全沙箱机制，JS 无法直接获取用户选定文件夹的完整本地绝对路径 (如 C:\...)
                // 这是一个浏览器硬性限制。
                // 
                // 替代方案：
                // 我们只能做一个"伪"按钮，实际上 ComfyUI 并没有原生 API 可以在浏览器端选择服务器端的绝对路径。
                // 除非后端配合 tkinter (但在 headless 服务器无效) 或 Electron。
                // 
                // 为了最佳体验，我们这里做一个变通：
                // 如果是本地运行 (localhost)，我们可以尝试提示用户。
                // 但为了不让用户困惑，最稳妥的方式是：提供一个方便的按钮，
                // 如果浏览器支持，尝试获取（通常不行），或者通过 copy-paste 辅助。
                
                // 这里我们实现一个"粘贴"辅助按钮，或者调用后端 API (如果 ComfyUI 有 dialog API)
                // ComfyUI 没有标准的 openFolderDialog API 暴露给前端。
                
                // 所以，这里的按钮主要起到 "提示/辅助" 作用，或者在特定浏览器配置下有效。
                // 实际上，大多数保存节点（如 Save Image）都只是让用户手动输入路径。
                
                // 下面是一个尝试使用 input file webkitdirectory 的实现，
                // 它可以获取文件夹名，但拿不到 "C:\Users\..." 这种完整路径。
                // 如果您是本地运行，最方便的还是手动复制路径。
                
                // 但是！既然您要求了"点击按钮打开系统资源管理器选择"，
                // 在纯 Web 可以在 input 上加 webkitdirectory，但获取不到全路径。
                // 
                // 我将添加一个按钮，样式上满足需求，功能上尽力而为：
                // 点击后会弹出一个提示，告知用户需要手动粘贴路径 (因为浏览器限制)。
                // 或者，如果环境允许，我们可以尝试 File System Access API (仅限 HTTPS/Localhost)
                
                this.addWidget("button", "choose_dir", "📂 复制/粘贴文件夹路径", async () => {
                    try {
                        const clipboardText = await navigator.clipboard.readText();
                        if (pathWidget) {
                            // 简单的判断，如果剪贴板看起来像路径
                            if (clipboardText.includes("\\") || clipboardText.includes("/")) {
                                if(confirm(`检测到剪贴板内容:\n${clipboardText}\n\n是否填入路径?`)) {
                                    pathWidget.value = clipboardText;
                                }
                            } else {
                                alert("剪贴板中似乎没有路径信息。请在资源管理器复制地址后点击此按钮。");
                            }
                        }
                    } catch (e) {
                        alert("无法读取剪贴板，请手动粘贴路径。");
                    }
                });
                
                // 将按钮移动到 save_path 上方 (通过重排 widgets 数组)
                // 默认 addWidget 加在最后。我们需要手动调整顺序。
                // 这有点 hacky，但为了布局好看。
                if (this.widgets.length > 2) {
                    const btn = this.widgets.pop(); // 取出刚加的按钮
                    const pathIdx = this.widgets.findIndex(w => w.name === "save_path");
                    if (pathIdx >= 0) {
                        this.widgets.splice(pathIdx, 0, btn); // 插到 save_path 前面
                    } else {
                        this.widgets.push(btn);
                    }
                }

                return r;
            };
        }
    },
});