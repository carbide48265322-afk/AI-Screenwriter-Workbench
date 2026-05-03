from abc import ABC, abstractmethod
from typing import Generator, AsyncGenerator


class BaseAIProvider(ABC):
    """Base class for AI providers."""

    @abstractmethod
    def generate(self, prompt: str) -> str:
        """Generate complete text synchronously.

        Args:
            prompt: The prompt to send to the AI.

        Returns:
            Generated text content.
        """
        pass

    @abstractmethod
    def generate_stream(self, prompt: str) -> Generator[str, None, None]:
        """Generate text with streaming synchronously.

        Args:
            prompt: The prompt to send to the AI.

        Yields:
            Text chunks as they are generated.
        """
        pass

    @abstractmethod
    async def agenerate_stream(self, prompt: str) -> AsyncGenerator[str, None]:
        """Generate text with streaming asynchronously.

        Args:
            prompt: The prompt to send to the AI.

        Yields:
            Text chunks as they are generated.
        """
        pass
