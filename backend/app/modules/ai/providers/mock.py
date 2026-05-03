import random
import time
from typing import Generator, AsyncGenerator

from .base import BaseAIProvider


MOCK_CONTENT = {
    "outline": [
        "这是一个关于命运与选择的故事，主角在面对重大抉择时展现出人性的光辉。",
        "故事围绕一个普通人的不普通经历展开，探讨了爱与牺牲的主题。",
        "一部充满悬疑和反转的作品，让观众在每个情节中都能发现新的线索。",
    ],
    "act": [
        "第一幕：意外相遇，主角命运开始转折",
        "第二幕：冲突升级，主角面临艰难抉择",
        "第三幕：真相大白，所有线索汇聚一处",
        "第四幕：高潮对决，命运的最后抉择",
        "第五幕：余韵悠长，故事落下帷幕",
    ],
    "episode": [
        "第1集：意外发现隐藏的真相，主角陷入困境",
        "第2集：神秘人物出现，带来新的线索",
        "第3集：冲突爆发，主角被迫做出选择",
        "第4集：真相逐渐浮出水面",
        "第5集：重大转折，剧情迎来新高潮",
        "第6集：危机降临，主角陷入绝境",
        "第7集：转机出现，希望重燃",
        "第8集：最终对决，命运的时刻",
    ],
    "script": [
        """【场景1：客厅/内景/日】

李明坐在沙发上，神情凝重地看着手中的文件。

李明：这份合同...你真的要签吗？

王芳：（走到窗边，背对着他）已经没有别的选择了。

李明：（站起身，走向她）我们可以想其他办法。

王芳：（转身，眼眶微红）三年了，我们已经等了三年。

李明：（握住她的手）那我们就再等一等。

王芳：（摇头）不，我不想再等了。""",
        """【场景1：办公室/内景/夜】

灯光昏暗，张伟独自坐在办公桌前。

张伟：（自言自语）这一切...到底是为了什么？

手机突然响起。

张伟：（接起电话）喂？

神秘人：（电话那头）张先生，有一笔生意想和您谈。

张伟：（警觉）你是谁？

神秘人：见面再说。明晚八点，旧仓库。""",
    ],
    "shot": [
        {
            "description": "【特写】男主面部表情，眉头紧锁，眼神中透露出复杂的情绪",
            "english_prompt": "Close-up shot of a young man with furrowed brows, complex emotions in his eyes, dramatic lighting, cinematic style",
        },
        {
            "description": "【全景】繁华的城市夜景，霓虹灯闪烁，车流不息",
            "english_prompt": "Wide shot of bustling city nightscape with neon lights, traffic flowing, urban atmosphere, cinematic",
        },
        {
            "description": "【中景】两人对峙，剑拔弩张的气氛",
            "english_prompt": "Medium shot of two characters confronting each other, tense atmosphere, cinematic composition",
        },
    ],
    "polish_script": [
        """【场景1：客厅/内景/日】

夕阳透过窗帘洒入，李明独坐沙发，手中紧攥那份文件。

李明：（低沉）这字...你真要签？

王芳：（背身望向窗外）别无选择。

李明：（起身逼近）我们再想想办法...

王芳：（转身，泪光闪烁）三年了...

李明：（轻握她手）那便再等。

王芳：（摇头）我不想再等。""",
        """【场景1：办公室/内景/夜】

昏暗灯光下，张伟独自对坐。

张伟：（自语）这一切...究竟为何？

电话骤响。

张伟：（接听）哪位？

神秘人：有一桩买卖想谈。

张伟：（警觉）你是...？

神秘人：面谈。明晚八点，老地方。""",
    ],
    "polish_shot": [
        "【特写·升格】泪珠从眼角滑落，在脸颊留下晶莹的轨迹，微风轻拂发丝，氛围感十足",
        "【全景·航拍】破晓时分，城市天际线被金色阳光勾勒，高楼林立，车流如织",
        "【中景·跟拍】男主快步穿过雨夜街道，雨水打湿衣襟，脚步坚定有力",
    ],
    "translate_prompt": [
        "Close-up shot of tear rolling down cheek, catching light, emotional and dramatic, cinematic quality",
        "Wide establishing shot of modern city skyline at golden hour, skyscrapers bathed in warm light, urban atmosphere",
        "Medium shot of character walking briskly through rainy night street, rain-soaked clothes, determined stride, moody lighting",
    ],
}


def _generate_with_delay(text: str, chunk_size: int = 10, delay: float = 0.05) -> Generator[str, None, None]:
    """Helper to generate text with simulated delay.

    Args:
        text: Text to generate.
        chunk_size: Size of each chunk.
        delay: Delay between chunks in seconds.

    Yields:
        Text chunks.
    """
    for i in range(0, len(text), chunk_size):
        time.sleep(delay)
        yield text[i:i + chunk_size]


class MockProvider(BaseAIProvider):
    """Mock AI provider for development and testing."""

    def __init__(self, delay: float = 0.1):
        """Initialize mock provider.

        Args:
            delay: Simulated delay between chunks in seconds.
        """
        self.delay = delay

    def generate(self, prompt: str) -> str:
        """Generate mock content based on prompt.

        Args:
            prompt: The prompt (used to determine content type).

        Returns:
            Mock generated content.
        """
        time.sleep(0.5)

        prompt_lower = prompt.lower()

        if "outline" in prompt_lower:
            return random.choice(MOCK_CONTENT["outline"])
        elif "act" in prompt_lower or "分幕" in prompt:
            return random.choice(MOCK_CONTENT["act"])
        elif "episode" in prompt_lower or "分集" in prompt:
            return random.choice(MOCK_CONTENT["episode"])
        elif "script" in prompt_lower or "剧本" in prompt:
            return random.choice(MOCK_CONTENT["script"])
        elif "shot" in prompt_lower or "分镜" in prompt:
            shot = random.choice(MOCK_CONTENT["shot"])
            return f"{shot['description']}\n\n[English Prompt]\n{shot['english_prompt']}"
        elif "polish" in prompt_lower or "润色" in prompt:
            if "shot" in prompt_lower or "分镜" in prompt:
                return random.choice(MOCK_CONTENT["polish_shot"])
            return random.choice(MOCK_CONTENT["polish_script"])
        elif "translate" in prompt_lower or "翻译" in prompt:
            return random.choice(MOCK_CONTENT["translate_prompt"])
        else:
            return f"[Mock Generated Content based on prompt: {prompt[:50]}...]"

    def generate_stream(self, prompt: str) -> Generator[str, None, None]:
        """Generate mock content with streaming.

        Args:
            prompt: The prompt.

        Yields:
            Text chunks.
        """
        content = self.generate(prompt)
        yield from _generate_with_delay(content, delay=self.delay)

    async def agenerate_stream(self, prompt: str) -> AsyncGenerator[str, None]:
        """Generate mock content with async streaming.

        Args:
            prompt: The prompt.

        Yields:
            Text chunks.
        """
        content = self.generate(prompt)
        for chunk in _generate_with_delay(content, delay=self.delay):
            yield chunk


def get_provider() -> BaseAIProvider:
    """Factory function to get the configured AI provider.

    Returns:
        Configured AI provider instance.
    """
    return MockProvider()
