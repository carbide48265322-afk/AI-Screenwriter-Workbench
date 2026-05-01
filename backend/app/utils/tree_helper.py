from typing import List, Dict, Any, Optional, TypeVar, Generic
from uuid import UUID


T = TypeVar('T')


def build_tree(
    items: List[Dict[str, Any]],
    id_field: str = "id",
    parent_field: str = "parent_id",
    children_field: str = "children"
) -> List[Dict[str, Any]]:
    item_map = {item[id_field]: item for item in items}
    root_items = []
    
    for item in items:
        parent_id = item.get(parent_field)
        if parent_id is None:
            root_items.append(item)
        else:
            parent = item_map.get(parent_id)
            if parent:
                if children_field not in parent:
                    parent[children_field] = []
                parent[children_field].append(item)
    
    return root_items


def flatten_tree(
    root_items: List[Dict[str, Any]],
    children_field: str = "children"
) -> List[Dict[str, Any]]:
    result = []
    
    def _flatten(items: List[Dict[str, Any]]):
        for item in items:
            children = item.pop(children_field, [])
            result.append(item)
            if children:
                _flatten(children)
    
    _flatten(root_items)
    return result


def get_all_descendant_ids(
    node_id: UUID,
    nodes: List[Dict[str, Any]],
    id_field: str = "id",
    parent_field: str = "parent_id"
) -> List[UUID]:
    descendant_ids = [node_id]
    
    children = [
        n for n in nodes
        if n.get(parent_field) == node_id
    ]
    
    for child in children:
        descendant_ids.extend(
            get_all_descendant_ids(child[id_field], nodes, id_field, parent_field)
        )
    
    return descendant_ids


def get_node_depth(
    node_id: UUID,
    nodes: List[Dict[str, Any]],
    id_field: str = "id",
    parent_field: str = "parent_id"
) -> int:
    node_map = {n[id_field]: n for n in nodes}
    depth = 0
    current_id = node_id
    
    while current_id:
        node = node_map.get(current_id)
        if not node:
            break
        parent_id = node.get(parent_field)
        if parent_id:
            depth += 1
            current_id = parent_id
        else:
            break
    
    return depth


def get_node_path(
    node_id: UUID,
    nodes: List[Dict[str, Any]],
    id_field: str = "id",
    parent_field: str = "parent_id",
    title_field: str = "title"
) -> List[str]:
    node_map = {n[id_field]: n for n in nodes}
    path = []
    current_id = node_id
    
    while current_id:
        node = node_map.get(current_id)
        if not node:
            break
        path.insert(0, node.get(title_field, str(node[id_field])))
        current_id = node.get(parent_field)
    
    return path


def sort_tree_by_order(
    items: List[Dict[str, Any]],
    order_field: str = "sort_order",
    children_field: str = "children"
) -> List[Dict[str, Any]]:
    sorted_items = sorted(items, key=lambda x: x.get(order_field, 0))
    
    for item in sorted_items:
        children = item.get(children_field, [])
        if children:
            item[children_field] = sort_tree_by_order(children, order_field, children_field)
    
    return sorted_items
