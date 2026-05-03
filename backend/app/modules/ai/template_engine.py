import os
from pathlib import Path
from typing import Dict, Any, Optional
from jinja2 import Environment, FileSystemLoader, select_autoescape

from app.config import settings
import structlog

logger = structlog.get_logger()


class PromptTemplateEngine:
    """Jinja2-based prompt template engine for AI generation."""

    def __init__(self):
        self._env: Optional[Environment] = None

    @property
    def env(self) -> Environment:
        """Lazy load Jinja2 environment."""
        if self._env is None:
            template_dir = Path(__file__).parent / "prompts"

            if not template_dir.exists():
                logger.warning("prompt_template_dir_not_found", path=str(template_dir))
                template_dir.mkdir(parents=True, exist_ok=True)

            self._env = Environment(
                loader=FileSystemLoader(str(template_dir)),
                autoescape=select_autoescape(['html', 'xml']),
                trim_blocks=True,
                lstrip_blocks=True,
            )

        return self._env

    def _find_template_file(self, template_name: str) -> str:
        """Find template file path from template name.

        Handles templates in subdirectories like 'generate_children/outline_to_act'.
        If not found directly, searches subdirectories.
        """
        template_file = f"{template_name}.j2"

        # Check if it exists in root prompts directory
        root_prompts = Path(__file__).parent / "prompts"
        if (root_prompts / template_file).exists():
            return template_file

        # Search in subdirectories
        for subdir in ["generate_children", "polish", "translate"]:
            subdir_path = root_prompts / subdir
            if subdir_path.exists() and (subdir_path / template_file).exists():
                return f"{subdir}/{template_file}"

        # If template_name already contains subdir (e.g., "generate_children/outline_to_act")
        if "/" in template_name:
            parts = template_name.split("/")
            if len(parts) == 2:
                subdir, name = parts
                if (root_prompts / subdir / f"{name}.j2").exists():
                    return template_file

        # Try searching by pattern
        for subdir in ["generate_children", "polish", "translate"]:
            subdir_path = root_prompts / subdir
            if subdir_path.exists():
                for t_file in subdir_path.glob("*.j2"):
                    base_name = t_file.stem
                    if base_name == template_name or base_name == template_name.replace(f"{subdir}_", ""):
                        return f"{subdir}/{t_file.name}"

        raise FileNotFoundError(f"Template '{template_name}' not found")

    def render(
        self,
        template_name: str,
        context: Dict[str, Any],
        **kwargs: Any
    ) -> str:
        """Render a template with the given context.

        Args:
            template_name: Name of the template file (without .j2 extension).
            context: Context dictionary for template rendering.
            **kwargs: Additional context variables.

        Returns:
            Rendered template string.
        """
        try:
            template_path = self._find_template_file(template_name)
            template = self.env.get_template(template_path)

            merged_context = {**context, **kwargs}

            rendered = template.render(**merged_context)

            logger.info("template_rendered",
                       template=template_name,
                       path=template_path,
                       context_keys=list(merged_context.keys()))

            return rendered

        except FileNotFoundError as e:
            logger.error("template_not_found", template=template_name, error=str(e))
            raise
        except Exception as e:
            logger.error("template_render_failed",
                        template=template_name,
                        error=str(e))
            raise

    def render_string(
        self,
        template_string: str,
        context: Dict[str, Any],
        **kwargs: Any
    ) -> str:
        """Render a template from string.

        Args:
            template_string: Template string.
            context: Context dictionary.
            **kwargs: Additional context variables.

        Returns:
            Rendered string.
        """
        try:
            template = self.env.from_string(template_string)
            merged_context = {**context, **kwargs}
            return template.render(**merged_context)

        except Exception as e:
            logger.error("string_template_render_failed",
                        error=str(e))
            raise

    def list_templates(self, category: Optional[str] = None) -> list:
        """List available templates.

        Args:
            category: Optional category filter (generate_children, polish, translate).

        Returns:
            List of template names (without paths).
        """
        root_prompts = Path(__file__).parent / "prompts"
        templates = []

        if category:
            category_dir = root_prompts / category
            if category_dir.exists():
                for t_file in category_dir.glob("*.j2"):
                    templates.append(f"{category}/{t_file.stem}")
        else:
            for subdir in ["generate_children", "polish", "translate"]:
                category_dir = root_prompts / subdir
                if category_dir.exists():
                    for t_file in category_dir.glob("*.j2"):
                        templates.append(f"{subdir}/{t_file.stem}")

        return sorted(templates)


template_engine = PromptTemplateEngine()


def render_prompt(
    template_name: str,
    context: Dict[str, Any],
    **kwargs: Any
) -> str:
    """Convenience function to render a prompt template.

    Args:
        template_name: Template name (e.g., "act_to_episode", "script_polish").
        context: Context dictionary.
        **kwargs: Additional variables.

    Returns:
        Rendered prompt string.
    """
    return template_engine.render(template_name, context, **kwargs)
