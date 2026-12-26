import { supabase } from "./supabaseClient";
import {Member} from "@/types/gym";

interface MemberRow {
    id: string;
    name: string;
    email: string;
    code: string;
    valid_until: string;
}

const toMember = (row: MemberRow): Member => ({
    id: row.id,
    name: row.name,
    email: row.email,
    code: row.code,
    validUntil: row.valid_until,
});

// READ
export async function fetchMembers(): Promise<Member[]> {
    const { data, error } = await supabase
        .from("members")
        .select("id, name, email, code, valid_until")
        .order("name", { ascending: true });

    if (error) throw error;
    return (data ?? []).map(toMember);
}

// CREATE
export async function createMember(input: {
    name: string;
    email: string;
    code: string;
    validUntil: string;
}): Promise<Member> {
    const { data, error } = await supabase
        .from("members")
        .insert({
            name: input.name.trim(),
            email: input.email.trim(),
            code: input.code.trim().toUpperCase(),
            valid_until: input.validUntil,
        })
        .select("id, name, email, code, valid_until")
        .single();

    if (error) throw error;
    return toMember(data);
}

// UPDATE
export async function updateMember(
    id: string,
    input: Partial<{ name: string; code: string; email: string; validUntil: string }>,
): Promise<Member> {
    const payload: Partial<MemberRow> = {};
    if (input.name !== undefined) payload.name = input.name.trim();
    if (input.email !== undefined) payload.email = input.email.trim();
    if (input.code !== undefined) payload.code = input.code.trim().toUpperCase();
    if (input.validUntil !== undefined) payload.valid_until = input.validUntil;

    const { data, error } = await supabase
        .from("members")
        .update(payload)
        .eq("id", id)
        .select("id, name, email, code, valid_until")
        .single();

    if (error) throw error;
    return toMember(data);
}

// DELETE
export async function deleteMember(id: string): Promise<void> {
    const { error } = await supabase.from("members").delete().eq("id", id);
    if (error) throw error;
}