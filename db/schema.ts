import {sqliteTable,text} from 'drizzle-orm/sqlite-core';
export const integrationSecrets=sqliteTable('integration_secrets',{
 id:text('id').primaryKey(),
 ciphertext:text('ciphertext').notNull(),
 updatedAt:text('updated_at').notNull(),
});
