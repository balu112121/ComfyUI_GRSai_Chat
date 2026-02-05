import sys

# 定义 Web 目录
WEB_DIRECTORY = "./web/js" 
NODE_CLASS_MAPPINGS = {}
NODE_DISPLAY_NAME_MAPPINGS = {}
__all__ = ["NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS", "WEB_DIRECTORY"]

print(f" 🔐 GRSai Plugin Loading (Encrypted Mode)...")

try:
    # 1. 动态导入编译后的模块 (.pyd)
    from . import grsai_nodes
    from . import Gemini_Imagen_Generator
    from . import grsai_auth
    from . import Grsai_Batch_Reasoner

    # ========================================================
    # 2. 注册 grsai_nodes 中的节点
    # ========================================================
    NODE_CLASS_MAPPINGS.update({
        "GRSaiChatNode": grsai_nodes.GRSaiChatNode,
        "GRSaiShowTextNode": grsai_nodes.GRSaiShowTextNode,
        "GRSaiShowTextNativeNode": grsai_nodes.GRSaiShowTextNativeNode, 
        "GRSaiFileLoaderNode": grsai_nodes.GRSaiFileLoaderNode,
        "GRSaiCodeParserNode": grsai_nodes.GRSaiCodeParserNode,
        "GRSaiChatHistoryNode": grsai_nodes.GRSaiChatHistoryNode,
        "GRSaiImageStitchNode": grsai_nodes.GRSaiImageStitchNode,
        "GrsaiConcurrencyBananaNode": grsai_nodes.GrsaiConcurrencyBananaNode,
        "GrsaiContinuousFixNode": grsai_nodes.GrsaiContinuousFixNode,
        "GRSaiCustomLayoutNode": grsai_nodes.GRSaiCustomLayoutNode,
    })
    NODE_DISPLAY_NAME_MAPPINGS.update({
        "GRSaiChatNode": "多模态对话 (老王对话)",
        "GRSaiShowTextNode": "文本展示 (老王修饰)",
        "GRSaiShowTextNativeNode": "文本显示 (老王显示)", 
        "GRSaiFileLoaderNode": "文件读取 (老王文件)",
        "GRSaiCodeParserNode": "脚本提取器 (30个老王)",
        "GRSaiChatHistoryNode": "聊天记录 (老王记录)",
        "GRSaiImageStitchNode": "图像拼接 (30个老王合体)",
        "GrsaiConcurrencyBananaNode": "老王并发香蕉爆发节点 🍌💥",
        "GrsaiContinuousFixNode": "老王的连图修复器 🔧",
        "GRSaiCustomLayoutNode": "老王详情页自定义排版 (交互切片) ✂️",
    })

    # ========================================================
    # 3. 注册 Gemini_Imagen_Generator 中的节点
    # ========================================================
    NODE_CLASS_MAPPINGS.update({
        "GrsaiNanoBananaNode": Gemini_Imagen_Generator.GrsaiNanoBananaNode,
        "GrsaiEcommerceTranslatorNode": Gemini_Imagen_Generator.GrsaiEcommerceTranslatorNode,
        "GrsaiSliceFilterNode": Gemini_Imagen_Generator.GrsaiSliceFilterNode,
        "GrsaiSaverNode": Gemini_Imagen_Generator.GrsaiSaverNode,
        "GrsaiBatchLoaderNode": Gemini_Imagen_Generator.GrsaiBatchLoaderNode,
        "GrsaiImageMixerNode": Gemini_Imagen_Generator.GrsaiImageMixerNode, 
        "GrsaiCreditQueryNode": Gemini_Imagen_Generator.GrsaiCreditQueryNode,
    })
    NODE_DISPLAY_NAME_MAPPINGS.update({
        "GrsaiNanoBananaNode": "Nano Banana 老王绘画 (独立版) 🍌⚡",
        "GrsaiEcommerceTranslatorNode": "老王的电商详情页翻译 🍌🌐",
        "GrsaiSliceFilterNode": "老王的图片/视频管理器 🗑️",
        "GrsaiSaverNode": "老王的筛选图保存器 💾",
        "GrsaiBatchLoaderNode": "老王批量图片加载器 📂",
        "GrsaiImageMixerNode": "老王图像混合器 (中性灰/图层) 🧪",
        "GrsaiCreditQueryNode": "老王积分查询 💰",
    })

    # ========================================================
    # 4. 注册 grsai_auth 中的节点
    # ========================================================
    NODE_CLASS_MAPPINGS.update({
        "GrsaiKeyAuthManagerNode": grsai_auth.GrsaiKeyAuthManagerNode
    })
    NODE_DISPLAY_NAME_MAPPINGS.update({
        "GrsaiKeyAuthManagerNode": "🔑 Key与授权管理"
    })

    # ========================================================
    # 5. 注册 Grsai_Batch_Reasoner 中的节点
    # ========================================================
    NODE_CLASS_MAPPINGS.update({
        "GrsaiBatchReasonerNode": Grsai_Batch_Reasoner.GrsaiBatchReasonerNode,
        "GrsaiImageScalerNode": Grsai_Batch_Reasoner.GrsaiImageScalerNode,
    })
    NODE_DISPLAY_NAME_MAPPINGS.update({
        "GrsaiBatchReasonerNode": "老王批量推理器 🧠",
        "GrsaiImageScalerNode": "老王图像按比例缩放 📐",
    })

    print(f"📊 [GRSai] 共加载 {len(NODE_CLASS_MAPPINGS)} 个节点")
    print(" ✅ Load Success.")

except ImportError as e:
    print(f" ❌ Load Failed: 无法找到适配 Python {sys.version_info.major}.{sys.version_info.minor} 的 .pyd 文件")
    print(f" Error: {e}")
    print(" 💡 提示: 请确保已运行 build.bat 并且删除原有的 .py 源码文件")
except Exception as e:
    print(f" ❌ Load Failed: 未知错误")
    print(f" Error: {e}")