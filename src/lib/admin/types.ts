/** Result shape every admin server action returns (consumed by <ActionForm>). */
export type ActionState = { ok: boolean; message: string; at: number } | null;
export type AdminAction = (state: ActionState, formData: FormData) => Promise<ActionState>;
