// Keep the selection order so adding a stem doesn't regroup the bouquet.
export const capacity = 120
export class Stems {
  private ids: string[] = []
  get size() { return this.ids.length }
  [Symbol.iterator]() { return this.ids.values() }
  count(id: string) { return this.ids.filter(x => x === id).length }
  adjust(id: string, delta: number) {
    if (delta === 1 && this.size < capacity) this.ids.push(id)
    else if (delta === -1) {
      const at = this.ids.lastIndexOf(id)
      if (at >= 0) this.ids.splice(at, 1)
    }
  }
  load(data: unknown, valid: (id: string) => boolean) {
    this.ids = []
    if (!Array.isArray(data)) return
    for (const id of data) {
      if (typeof id === 'string' && valid(id)) this.adjust(id, 1)
      if (this.size === capacity) break
    }
  }
}
