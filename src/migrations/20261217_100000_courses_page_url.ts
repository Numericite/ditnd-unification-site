import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// La présentation des formations passe de /se-former à
// /presentation-formations-tnd (redirection dans src/utils/page-redirects.js) :
// les liens saisis pointent directement vers la nouvelle adresse, ancres
// comprises (/se-former#selection).
const COLUMNS: Array<[table: string, column: string]> = [
  ['menu_items', 'link_internal_url'],
  ['menu_items_children', 'link_internal_url'],
  ['footer_bottom_links', 'link_internal_url'],
  ['commissions', 'link_internal_url'],
  ['courses_page', 'header_primary_link_link_internal_url'],
  ['courses_page', 'header_secondary_link_link_internal_url'],
  ['courses_page', 'catalogue_more_link_link_internal_url'],
  ['redirects', 'to_url'],
]

const move = (from: string, to: string) =>
  sql.raw(
    COLUMNS.map(
      ([table, column]) => `
  UPDATE "${table}" SET "${column}" = '${to}' || substr("${column}", ${from.length + 1})
  WHERE "${column}" = '${from}' OR "${column}" LIKE '${from}#%' OR "${column}" LIKE '${from}?%';`,
    ).join(''),
  )

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(move('/se-former', '/presentation-formations-tnd'))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(move('/presentation-formations-tnd', '/se-former'))
}
