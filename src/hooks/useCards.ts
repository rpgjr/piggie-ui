import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { accountService } from '@/services/accountService'
import type { CardInput, TileInput } from '@/types/account'

const cardsKey = (id: number) => ['budget', id, 'cards']
const tilesKey = (id: number) => ['budget', id, 'tiles']

export const useCards = (id: number, enabled = true) => useQuery({ queryKey: cardsKey(id), queryFn: () => accountService.cards(id), enabled })
export const useTiles = (id: number) => useQuery({ queryKey: tilesKey(id), queryFn: () => accountService.tiles(id) })

/** Card balances can change the money in of this cutoff, so the budget is read again too. */
function useCardMutation<V>(id: number, fn: (vars: V) => Promise<unknown>, success: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    meta: { success },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['budget', id] }),
  })
}

export const useAddCard = (id: number) => useCardMutation(id, (input: CardInput) => accountService.addCard(id, input), 'Card added')
export const useUpdateCard = (id: number) =>
  useCardMutation(id, ({ cardId, input }: { cardId: number; input: CardInput }) => accountService.updateCard(id, cardId, input), 'Card saved')
export const useRemoveCard = (id: number) => useCardMutation(id, (cardId: number) => accountService.removeCard(id, cardId), 'Card removed')
export const useAddTile = (id: number) => useCardMutation(id, (input: TileInput) => accountService.addTile(id, input), 'Tile added')
export const useRenameTile = (id: number) =>
  useCardMutation(id, ({ tileId, label }: { tileId: number; label: string }) => accountService.renameTile(id, tileId, label), 'Tile renamed')
export const useRemoveTile = (id: number) => useCardMutation(id, (tileId: number) => accountService.removeTile(id, tileId), 'Tile removed')
