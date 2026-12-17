import type { OrderItem } from '../types/order.types'

export const DEFAULT_MENU_ITEMS: OrderItem[] = [
  { id: 'item-1', name: 'Smash Burger Clássico', emoji: 'BRG', price: 28.9 },
  { id: 'item-2', name: 'Duplo Bacon Cheddar', emoji: 'DBL', price: 36.9 },
  { id: 'item-3', name: 'Batata Rústica', emoji: 'BAT', price: 18.5 },
  { id: 'item-4', name: 'Fritas Cheddar & Bacon', emoji: 'FRC', price: 24.0 },
  { id: 'item-5', name: 'Nuggets Crocantes (8 un)', emoji: 'NUG', price: 22.0 },
  { id: 'item-6', name: 'Milkshake de Morango 400ml', emoji: 'MLK', price: 19.9 },
  { id: 'item-7', name: 'Refrigerante Lata 350ml', emoji: 'REF', price: 7.5 },
  { id: 'item-8', name: 'Sundae de Caramelo', emoji: 'SND', price: 14.9 },
]

export const CUSTOMER_PRESETS: Array<{ name: string; avatar: string }> = [
  { name: 'Alice', avatar: 'AL' },
  { name: 'Bruno', avatar: 'BR' },
  { name: 'Carlos', avatar: 'CA' },
  { name: 'Diana', avatar: 'DI' },
  { name: 'Eduardo', avatar: 'ED' },
  { name: 'Fernanda', avatar: 'FE' },
  { name: 'Gabriel', avatar: 'GA' },
  { name: 'Helena', avatar: 'HE' },
  { name: 'Igor', avatar: 'IG' },
  { name: 'Julia', avatar: 'JU' },
  { name: 'Lucas', avatar: 'LU' },
  { name: 'Mariana', avatar: 'MA' },
  { name: 'Nicolas', avatar: 'NI' },
  { name: 'Olivia', avatar: 'OL' },
  { name: 'Pedro', avatar: 'PE' },
]
