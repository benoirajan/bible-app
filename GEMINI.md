# Gemini Foundation Mandates

## Core Development Workflow
- **Atomic Commits**: For EVERY code change, you MUST execute `git add .` and `git commit -m "Detailed summary"` as separate shell commands immediately after the modification. Never batch changes across multiple turns without committing.
- **Import Precision**: Always use the `type` keyword for interface/type-only imports (e.g., `import { type BibleVerse } from './database'`) to ensure compatibility with the Vite/TypeScript build system.

## Architectural Standards
- **Database Persistence**: 
  - Primary Local Store: **Dexie.js**.
  - Primary Cloud Store: **Supabase**.
- **Data Synchronization**:
  - Mapping: Map local **camelCase** fields to remote **snake_case** columns during push/pull.
  - Conflict Resolution: Use "Last Writer Wins" by comparing `updatedAt` timestamps.
  - Sequence: Always run `pushLocalChanges()` before `pullRemoteChanges()` in the master sync loop.
- **State Management**: Use `SettingsContext` for global UI preferences (theme, font size) and persist these values in the Dexie `settings` table.

## Component & UI Guidelines
- **Styling**: Prefer clean, readable layouts with a sidebar for navigation and a focused center for reading. Use CSS variables defined in `App.css` for consistency.
- **Search**: Limit results to 50 for performance and provide immediate navigation to specific verses.
- **History**: Automatically track reading progress using a debounced (2s) effect in the `Reader` component.

## Data Seeding
- **Standardization**: Use the established `BOOK_NAME_MAP` in `seeder.ts` for all book ID generation to prevent collisions (e.g., `jdg` for Judges, `jud` for Jude).
- **Performance**: Use `bulkPut` in chunks of 5,000 for large-scale imports within transactions.
