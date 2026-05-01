import React, { useEffect, useRef } from 'react';
import { useCanvasStore } from '../../../../store/canvasStore';
import { MenuItem } from './MenuItem';
import { MenuDivider } from './MenuDivider';
import type { NodeType } from '../../../../types/node';

const nodeTypeActions: Record<NodeType, { icon: string; label: string; action: string }[]> = {
  outline: [
    { icon: '🎬', label: '添加分幕', action: 'addAct' },
    { icon: '✨', label: '生成子节点', action: 'generateChildren' },
    { icon: '📝', label: '编辑摘要', action: 'editSummary' },
  ],
  act: [
    { icon: '📺', label: '添加分集', action: 'addEpisode' },
    { icon: '📝', label: '编辑内容', action: 'editContent' },
  ],
  episode: [
    { icon: '📝', label: '添加剧本', action: 'addScript' },
    { icon: '📝', label: '编辑内容', action: 'editContent' },
  ],
  script: [
    { icon: '✨', label: '润色内容', action: 'polish' },
    { icon: '📷', label: '添加分镜', action: 'addShot' },
    { icon: '📝', label: '编辑对话', action: 'editDialogue' },
  ],
  shot: [
    { icon: '🌐', label: '翻译提示词', action: 'translatePrompt' },
    { icon: '📝', label: '编辑内容', action: 'editContent' },
  ],
  character: [
    { icon: '📝', label: '编辑人物信息', action: 'editCharacter' },
    { icon: '🔗', label: '关联到剧本', action: 'linkToScript' },
  ],
  scene: [
    { icon: '📝', label: '编辑场景信息', action: 'editScene' },
    { icon: '🔗', label: '关联到剧本', action: 'linkToScript' },
  ],
};

export const ContextMenu: React.FC = () => {
  const menuRef = useRef<HTMLDivElement>(null);
  const {
    contextMenu,
    nodes,
    hideContextMenu,
    deleteNode,
    copyNode,
    pasteNode,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useCanvasStore();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        hideContextMenu();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        hideContextMenu();
      }
    };

    if (contextMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [contextMenu, hideContextMenu]);

  if (!contextMenu) return null;

  const isCanvasMenu = !contextMenu.nodeId;
  const node = isCanvasMenu ? null : nodes.find((n) => n.id === contextMenu.nodeId);

  if (!isCanvasMenu && !node) return null;

  const nodeType = node?.data.type as NodeType;
  const specificActions = nodeType ? (nodeTypeActions[nodeType] || []) : [];

  const handleSpecificAction = (action: string) => {
    console.log(`执行操作: ${action}，节点ID: ${contextMenu.nodeId}`);
    hideContextMenu();
  };

  return (
    <div
      ref={menuRef}
      style={{
        position: 'fixed',
        left: `${contextMenu.x}px`,
        top: `${contextMenu.y}px`,
        minWidth: '180px',
        backgroundColor: 'rgba(30, 30, 30, 0.95)',
        borderRadius: '8px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(10px)',
        padding: '4px 0',
        zIndex: 2000,
      }}
    >
      <MenuItem
        icon="↩️"
        label="撤销 (Ctrl+Z)"
        onClick={() => { undo(); hideContextMenu(); }}
        disabled={!canUndo}
      />
      <MenuItem
        icon="↪️"
        label="重做 (Ctrl+Y)"
        onClick={() => { redo(); hideContextMenu(); }}
        disabled={!canRedo}
      />
      
      {!isCanvasMenu && (
        <>
          <MenuDivider />
          
          {specificActions.map((item, index) => (
            <MenuItem
              key={index}
              icon={item.icon}
              label={item.label}
              onClick={() => handleSpecificAction(item.action)}
            />
          ))}
          
          <MenuDivider />
          
          <MenuItem
            icon="🗑️"
            label="删除节点"
            onClick={() => deleteNode(contextMenu.nodeId!)}
            danger
          />
          <MenuItem
            icon="📋"
            label="复制节点"
            onClick={() => copyNode(contextMenu.nodeId!)}
          />
        </>
      )}
      
      <MenuItem
        icon="📌"
        label="粘贴节点"
        onClick={() => { pasteNode(); hideContextMenu(); }}
      />
    </div>
  );
};
