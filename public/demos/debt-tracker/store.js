// Keeps the demo's data in memory, in place of the app's real database.
// Nothing is sent or saved anywhere. Reloading the page starts over.
export function createStore(tables, onChange) {
  let next = 0;
  const changed = () => onChange(tables);
  const find = (table, id) => tables[table].findIndex((row) => row.id === id);
  return {
    async add(table, row) {
      tables[table].unshift({ ...row, id: `new-${next++}` });
      changed();
    },
    async insert(table, id, row) {
      tables[table].push({ ...row, id });
      changed();
    },
    async update(table, id, fields) {
      const i = find(table, id);
      if (i < 0) throw new Error("That item no longer exists.");
      tables[table][i] = { ...tables[table][i], ...fields };
      changed();
    },
    async remove(table, id) {
      const i = find(table, id);
      if (i >= 0) tables[table].splice(i, 1);
      changed();
    },
    async setBillsPaid(month, paid) {
      tables.billpaid[month] = { paid };
      changed();
    },
    async patch(name, fields) {
      tables[name] = { ...tables[name], ...fields };
      changed();
    },
  };
}
