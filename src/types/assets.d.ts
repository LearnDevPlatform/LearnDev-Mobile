/*
  Declarações para arquivos importados via require pelo Metro.
  Necessário para as fontes locais (assets/fonts/*.ttf) e para a fonte de
  ícones do react-native-vector-icons.
*/
declare module '*.ttf' {
  const asset: number
  export default asset
}

declare module '*.otf' {
  const asset: number
  export default asset
}

declare module '*.png' {
  const asset: number
  export default asset
}
