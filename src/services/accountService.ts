import { http } from '@/services/api'
import type { Card, CardInput, Tile, TileInput } from '@/types/account'

const cards = (trackerId: number) => `/trackers/${trackerId}/accounts`
const tiles = (trackerId: number) => `/trackers/${trackerId}/tiles`

export const accountService = {
  cards: (id: number) => http.get<Card[]>(cards(id)),
  addCard: (id: number, input: CardInput) => http.post<Card[]>(cards(id), input),
  updateCard: (id: number, cardId: number, input: CardInput) => http.put<Card[]>(`${cards(id)}/${cardId}`, input),
  removeCard: (id: number, cardId: number) => http.del<Card[]>(`${cards(id)}/${cardId}`),
  tiles: (id: number) => http.get<Tile[]>(tiles(id)),
  addTile: (id: number, input: TileInput) => http.post<Tile[]>(tiles(id), input),
  renameTile: (id: number, tileId: number, label: string) => http.patch<Tile[]>(`${tiles(id)}/${tileId}`, { label }),
  removeTile: (id: number, tileId: number) => http.del<Tile[]>(`${tiles(id)}/${tileId}`),
}
