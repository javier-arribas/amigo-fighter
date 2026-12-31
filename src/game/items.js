// Objeto que presta cada compañero de esquina. Los rivales que ya tenían dos
// especiales conservan ambos. El resto puede usar su objeto con abajo + especial.
const items = {
  arturo:   ['PLACA',        '#ffd14a', 280,  9, 450],
  wark:     ['PRETZEL',      '#ffa437', 250, 10, 620, true],
  tadeo:    ['BOTIQUÍN',     '#fe596b', 235, 12, 340],
  fer:      ['MICRÓFONO',    '#7ddaff', 310,  9, 580],
  perico:   ['VINILO',       '#ff56ad', 340,  8, 820],
  miguel:   ['RAQUETA',      '#7affdc', 250, 11, 630],
  fayos:    ['SATURNO',      '#ffab53', 210, 13, 200],
  cardenas: ['RADIO',        '#ffd23f', 235, 12, 270, true],
  javi:     ['TECLADO',      '#64ff83', 300, 10, 460],
  oscar:    ['BOTA MILITAR', '#c4e18a', 275, 10, 530, true],
  canals:   ['BOTA DE TACOS',  '#d5ff3f', 325,  9, 650, true],
  mateo:    ['CUBO DE PINTURA','#ff50a4',230,12,370],
  diego:    ['LAUREL',       '#ffe564', 290, 10, 500],
  justo:    ['MATE',         '#91defd', 260, 11, 360],
};

export const itemIds = [...Object.keys(items), 'balon', 'copa'];

export function equipItems(roster) {
  for (const def of roster) {
    const row=items[def.id];
    if (!row) continue;
    const [nombre,color,speed,dmg,spin,ground=false]=row;
    def.item = {
      tipo:'bola', nombre, color, objeto:def.id,
      vuelo:{speed,dmg,spin,ground}, altoImagen:16,
      curva:['perico','javi','diego'].includes(def.id),
    };
    if (!def.especial2 && !def.soloUnAtaque) def.especial2=def.item;
  }
}

export function itemIcon(scene,id,x,y,size) {
  const sprite=scene.add.image(x,y,'item_'+id);
  return sprite.setDisplaySize(size,size);
}

