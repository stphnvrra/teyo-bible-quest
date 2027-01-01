import { loadEnvConfig } from '@next/env';
import { createClient } from '@supabase/supabase-js';

type Command = 'audit' | 'assign' | 'validate' | 'report';
const [command, ...args] = process.argv.slice(2);
const commands: Command[] = ['audit', 'assign', 'validate', 'report'];

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

if (!commands.includes(command as Command)) fail('Usage: levels <audit|assign|validate|report> [--dry-run | --apply --confirm-project <ref>]');
const apply = args.includes('--apply');
const dryRun = args.includes('--dry-run');
const confirmIndex = args.indexOf('--confirm-project');
const confirmation = confirmIndex < 0 ? undefined : args[confirmIndex + 1];
const allowed = args.every((arg, index) => arg === '--apply' || arg === '--dry-run' ||
  arg === '--confirm-project' || (index === confirmIndex + 1 && confirmIndex >= 0));
if (!allowed || (apply && dryRun) || (command !== 'assign' && args.length > 0) ||
    (confirmIndex >= 0 && (!apply || !confirmation)) || (apply && !confirmation)) {
  fail('Use assign --dry-run, or assign --apply --confirm-project <project-ref>. Other commands take no flags.');
}

loadEnvConfig(process.cwd());
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) fail('Missing server-side Supabase configuration.');
const host = new URL(url).hostname;
const project = host.endsWith('.supabase.co') ? host.slice(0, -'.supabase.co'.length) : host;
if (apply && confirmation !== project) fail('Project confirmation does not match the configured Supabase host.');

const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const rpc = command === 'validate' ? 'validate_fixed_quest_levels' :
  command === 'assign' && apply ? 'assign_fixed_quest_levels' : 'audit_fixed_quest_levels';

async function main() {
  const { data, error } = await client.rpc(rpc);
  if (error) fail(`Unable to run ${rpc}: ${error.message}. Check that the fixed-level migration is installed on the intended database.`);
  console.log(JSON.stringify({ project, operation: command === 'assign' && !apply ? 'dry-run' : command, report: data }, null, 2));
  if (command === 'validate' && (!data || typeof data !== 'object' || !('valid' in data) || data.valid !== true)) {
    fail('Fixed-level validation failed.');
  }
}
void main().catch(error => fail(error instanceof Error ? error.message : 'Level operation failed.'));
