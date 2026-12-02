import { z } from "zod";

export const artifactKindSchema = z.enum(["folder", "file"]);

export const artifactSchema = z.object({
	id: z.string(),
	name: z.string(),
	kind: artifactKindSchema,
	parentId: z.string().nullable(),
});

export const artifactsSchema = z.array(artifactSchema);

export const newArtifactSchema = artifactSchema.pick({
	name: true,
	kind: true,
	parentId: true,
});

export type ArtifactKind = z.infer<typeof artifactKindSchema>;
export type Artifact = z.infer<typeof artifactSchema>;
export type NewArtifact = z.infer<typeof newArtifactSchema>;
