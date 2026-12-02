import { handleEA } from '../../../lib/ea.js';
export const dynamic = 'force-dynamic';
export async function GET() { return handleEA(); }
