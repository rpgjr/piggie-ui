export type AccountType = 'CASH' | 'BANK' | 'EWALLET' | 'CREDIT_CARD'

/** A card or wallet with the balance a person keeps up to date. */
export interface Card {
  id: number
  name: string
  type: AccountType
  balance: number
  /** Counted in the Balance of the expense tracker. */
  includeInBalance: boolean
  /** Also shown in the budget's summary. */
  includeInBudget: boolean
  /** Credit cards only. */
  creditLimit: number | null
  creditTargetPercent: number | null
}

export interface CardInput {
  name: string
  type: AccountType
  balance: number
  includeInBalance: boolean
  includeInBudget: boolean
  creditLimit?: number
  creditTargetPercent?: number
}

export type TileType = 'ALLOWANCE' | 'CARD_BALANCE' | 'ALL_CARDS_BALANCE'

/** A tile added on top of the four fixed ones. */
export interface Tile {
  id: number
  type: TileType
  accountId: number | null
  label: string | null
}

export interface TileInput {
  type: TileType
  accountId?: number | null
  label?: string | null
}
