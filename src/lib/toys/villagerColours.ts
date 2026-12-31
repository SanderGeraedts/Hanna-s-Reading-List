/** The villagers' colours (T-0173, T-0187), for their pictures, their toys and the plain drawing; three rounds of cousins each. */
export interface VillagerColours {
  main: string
  belly: string
  dark: string
}

export const VILLAGER_COLOURS: Record<string, readonly VillagerColours[]> = {
  owl: [
    { main: '#c9a27e', belly: '#f3e3c8', dark: '#9c7656' },
    { main: '#b8a9d6', belly: '#efe8fa', dark: '#8e7fb4' },
    { main: '#9fc3b4', belly: '#e6f3ed', dark: '#6f9a88' },
  ],
  hedgehog: [
    { main: '#f0d9bd', belly: '#fbefdf', dark: '#9c7a5b' },
    { main: '#f3d6d6', belly: '#fdf0f0', dark: '#a8757a' },
    { main: '#e8e0c4', belly: '#f8f4e6', dark: '#8a7f5a' },
  ],
  mouse: [
    { main: '#cfc9d6', belly: '#f2eff5', dark: '#9a92a6' },
    { main: '#e3cdb4', belly: '#f8eee2', dark: '#a98c6c' },
    { main: '#c3d3e3', belly: '#eef4fa', dark: '#8299b0' },
  ],
  seal: [
    { main: '#aebfce', belly: '#e3ebf2', dark: '#7a8fa3' },
    { main: '#c8bfb4', belly: '#f1ece6', dark: '#958a7d' },
    { main: '#b9c9bd', belly: '#e9f1eb', dark: '#859a8a' },
  ],
  rabbit: [
    { main: '#f4ebe1', belly: '#fffaf4', dark: '#c4ad97' },
    { main: '#e7d3bd', belly: '#faf1e6', dark: '#b39577' },
    { main: '#dcd6ec', belly: '#f6f3fc', dark: '#a49cc4' },
  ],
  badger: [
    { main: '#9e98a3', belly: '#e9e6ec', dark: '#5f5966' },
    { main: '#a8a08f', belly: '#efebe2', dark: '#6b6455' },
    { main: '#97a3a8', belly: '#e6ecee', dark: '#5a666b' },
  ],
  // the shopkeepers (T-0187)
  bear: [
    { main: '#c49a74', belly: '#f2dfc8', dark: '#8f6a4c' },
    { main: '#d9b99a', belly: '#f8ecdd', dark: '#a3825f' },
    { main: '#b9a3c9', belly: '#efe7f6', dark: '#8a76a0' },
  ],
  cat: [
    { main: '#e9c9a8', belly: '#fbf1e6', dark: '#b08a66' },
    { main: '#c9c4d0', belly: '#f3f1f6', dark: '#8f899a' },
    { main: '#f0d0c4', belly: '#fcf1ec', dark: '#b98a7c' },
  ],
  fox: [
    { main: '#eaa376', belly: '#fbefe4', dark: '#b86f47' },
    { main: '#e7b58c', belly: '#fcf3ea', dark: '#ad7a50' },
    { main: '#d9a0a0', belly: '#fbeeee', dark: '#a66a6a' },
  ],
  squirrel: [
    { main: '#d2946c', belly: '#f6e4d2', dark: '#9c6544' },
    { main: '#c7a487', belly: '#f4e9de', dark: '#937259' },
    { main: '#b7a8a0', belly: '#f0ebe8', dark: '#857670' },
  ],
}

export const coloursOf = (animal: string, round: number): VillagerColours => {
  const list = VILLAGER_COLOURS[animal] ?? VILLAGER_COLOURS.mouse
  return list[round % list.length]
}
