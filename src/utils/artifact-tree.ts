import type { Artifact } from "@/types";

export type ArtifactNode = Artifact & { children: ArtifactNode[] };

export function buildArtifactTree(artifacts: Artifact[]) {
	const nodes = new Map<string, ArtifactNode>(
		artifacts.map((artifact) => [artifact.id, { ...artifact, children: [] }]),
	);
	const roots: ArtifactNode[] = [];

	for (const node of nodes.values()) {
		const parent = node.parentId ? nodes.get(node.parentId) : undefined;
		(parent ? parent.children : roots).push(node);
	}

	return roots;
}
