import { supabaseRepositories } from '../supabase/repositories';
import type { DataRepositories } from './interfaces';

/**
 * Active Data Layer Provider (Supabase).
 */
export const repositories: DataRepositories = supabaseRepositories;

export type { DataRepositories } from './interfaces';
