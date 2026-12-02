import type { Artifact } from "@/types";

export type NodeProps = Artifact & { children: NodeProps[] };

export function buildNodes(artifacts: Artifact[]) {
	const nodes = new Map<string, NodeProps>(
		artifacts.map((artifact) => [artifact.id, { ...artifact, children: [] }]),
	);
	const roots: NodeProps[] = [];

	for (const node of nodes.values()) {
		const parent = node.parentId ? nodes.get(node.parentId) : undefined;
		(parent ? parent.children : roots).push(node);
	}

	return roots;
}
