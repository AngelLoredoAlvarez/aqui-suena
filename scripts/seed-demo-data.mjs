import { createHash } from "node:crypto";

export const SEED_EPOCH = 1796850000;
export const SEED_SUBSCRIPTION_START = SEED_EPOCH - 2_592_000;
export const SEED_SUBSCRIPTION_END = 2082758400;

export const SEED_CATALOG = [
  {
    businessName: "Comida Casera Riquísima",
    category: "food",
    products: [
      {
        id: "seed-comida-casera-riquisima-comida-corrida",
        name: "Comida corrida",
        description:
          "Menú completo del día: sopa de entrada, guisado a elegir, arroz rojo, tortillas hechas a mano y agua fresca de cortesía. El guisado cambia cada día según lo que se cocine al momento; pregunta por las opciones disponibles. Porción abundante para una persona, preparada con ingredientes frescos de la región.",
        price: 8500,
      },
      {
        id: "seed-comida-casera-riquisima-enchiladas-verdes",
        name: "Enchiladas verdes",
        description:
          "Tres enchiladas de tortilla de maíz rellenas de pollo desmenuzado, bañadas en salsa verde de tomatillo y chile serrano, con crema, queso fresco y cebolla morada. Se sirven calientes con arroz de guarnición. Puedes pedirlas menos picantes o sin crema al hacer tu pedido.",
        price: 7500,
      },
      {
        id: "seed-comida-casera-riquisima-pollo-en-mole",
        name: "Pollo en mole",
        description:
          "Pieza de pollo cocida a fuego lento y bañada en mole poblano con chocolate, chiles secos y especias, acompañada de arroz blanco y tortillas de maíz. El mole se prepara en la casa y tiene un toque dulce-picante. Porción individual abundante; contiene chocolate y puede contener trazas de nuez.",
        price: 9500,
      },
      {
        id: "seed-comida-casera-riquisima-agua-fresca",
        name: "Agua fresca del día",
        description:
          "Vaso de 12 oz (355 ml) de agua fresca preparada al momento con fruta natural y azúcar de caña. Los sabores rotan cada día: jamaica, horchata, limón o melón; pregunta por el del día. Se sirve bien fría, con hielo aparte si lo prefieres y sin conservadores.",
        price: 2500,
      },
    ],
    services: [],
  },
  {
    businessName: "Comida Casera con Sabor a Perú",
    category: "food",
    products: [
      {
        id: "seed-comida-peru-lomo-saltado",
        name: "Lomo saltado",
        description:
          "Tiras de res salteadas al wok con cebolla morada, jitomate, ají amarillo y papas fritas, servidas sobre arroz blanco. Un plato abundante de la cocina peruana, con el toque cítrico del vinagre y la soya. Se prepara al momento; si no te gusta el picante, indícalo al ordenar.",
        price: 12000,
      },
      {
        id: "seed-comida-peru-arroz-con-pollo",
        name: "Arroz con pollo",
        description:
          "Arroz verde cocinado con cilantro fresco, cerveza y caldo de pollo, con una pierna de pollo dorada y tierna, acompañado de ensalada de lechuga, jitomate y cebolla. Receta casera de la casa, con porción generosa para una persona. Puede adaptarse sin cilantro si lo solicitas con anticipación.",
        price: 10000,
      },
      {
        id: "seed-comida-peru-causa-limena",
        name: "Causa limeña",
        description:
          "Porción de papa amarilla prensada, sazonada con ají amarillo y limón, rellena de pollo desmenuzado con mayonesa y vegetales. Se sirve fría con láminas de aguacate y un toque de huevo duro; es un plato fresco ideal para el calor. Contiene huevo y mayonesa.",
        price: 8000,
      },
      {
        id: "seed-comida-peru-chicha-morada",
        name: "Chicha morada",
        description:
          "Vaso de 12 oz (355 ml) de chicha morada preparada con maíz morado, cáscara de piña, canela y clavo, sin alcohol y endulzada ligeramente. Se sirve bien fría con hielo y unas gotas de limón. Bebida tradicional peruana, refrescante y sin colorantes artificiales.",
        price: 3000,
      },
    ],
    services: [],
  },
  {
    businessName: "Desayunos La Estación",
    category: "food",
    products: [
      {
        id: "seed-desayunos-estacion-chilaquiles",
        name: "Chilaquiles verdes",
        description:
          "Orden de chilaquiles con tortillas de maíz fritas y bañadas en salsa verde o roja, con crema, queso fresco y cebolla; puedes pedirlos con huevo estrellado por un costo adicional. Se acompañan de frijoles refritos. El nivel de picante se ajusta al gusto: pide la salsa aparte si la prefieres.",
        price: 8500,
      },
      {
        id: "seed-desayunos-estacion-huevos-rancheros",
        name: "Huevos rancheros",
        description:
          "Dos huevos estrellados sobre tortillas de maíz, bañados en salsa roja de chile ancho y jitomate, con frijoles negros refritos y queso fresco. Desayuno abundante, servido con un vaso de café de olla o agua fresca. Indica cómo prefieres los huevos (estrellados, revueltos o tibios).",
        price: 9000,
      },
      {
        id: "seed-desayunos-estacion-cafe-de-olla",
        name: "Café de olla",
        description:
          "Taza grande de café de olla preparado en olla de barro con canela, piloncillo y clavo, sin azúcar añadida ni jarabes. Servido caliente, en vaso de 12 oz. Acompaña idealmente los huevos rancheros o los chilaquiles; también está disponible para llevar.",
        price: 2500,
      },
    ],
    services: [],
  },
  {
    businessName: "El Sazón de Ale",
    category: "food",
    products: [
      {
        id: "seed-sazon-ale-enchiladas-suizas",
        name: "Enchiladas suizas",
        description:
          "Tres enchiladas rellenas de pollo bañadas en salsa verde cremosa, gratinadas con queso manchego y acompañadas de arroz blanco. Se hornean al momento para que el queso quede dorado. Puedes pedirlas con doble porción de queso o sin cebolla; porción individual generosa.",
        price: 9000,
      },
      {
        id: "seed-sazon-ale-tacos-dorados",
        name: "Tacos dorados",
        description:
          "Cuatro tacos dorados de tortilla de maíz rellenos de papa con chorizo o pollo, servidos con lechuga, crema, salsa verde y queso fresco desmoronado. Crujientes por fuera y suaves por dentro, acompañados de arroz. El relleno puede ser mixto si lo prefieres; pregunta por las opciones del día.",
        price: 8000,
      },
      {
        id: "seed-sazon-ale-agua-fresca",
        name: "Agua fresca",
        description:
          "Vaso de 12 oz (355 ml) de agua fresca natural hecha en casa; el sabor cambia diariamente entre jamaica, horchata, limón con pepino o fruta de temporada. Endulzada con moderación, se sirve fría y con hielo. Pregunta por el sabor del día al ordenar.",
        price: 3000,
      },
      {
        id: "seed-sazon-ale-hamburguesa",
        name: "Hamburguesa de res",
        description:
          "Hamburguesa de res a la parrilla de 150 g con queso amarillo, lechuga, jitomate, cebolla y aderezo de la casa en pan brioche, acompañada de papas a la francesa. Carne jugosa cocida al término que prefieras; puedes agregar tocino o aguacate por separado. Contiene gluten y lácteos.",
        price: 12500,
      },
      {
        id: "seed-sazon-ale-flan",
        name: "Flan napolitano",
        description:
          "Porción individual de flan napolitano casero, de textura cremosa y bañado en caramelo de piloncillo. Se prepara el día anterior y se sirve frío. Contiene leche, huevo y azúcar; ideal para compartir después de la comida o para llevar.",
        price: 4500,
      },
    ],
    services: [],
  },
  {
    businessName: "El Sazón de Ale — Desayunos",
    category: "food",
    products: [
      {
        id: "seed-sazon-ale-desayunos-molletes",
        name: "Molletes",
        description:
          "Orden de dos molletes de pan artesanal untado con frijoles refritos y cubierto de queso gratinado, con pico de gallo y salsa verde o roja aparte. Horneados al momento hasta que el queso se derrite. Puedes pedirlos con chorizo o huevo extra; porción abundante para empezar el día.",
        price: 6500,
      },
      {
        id: "seed-sazon-ale-desayunos-hot-cakes",
        name: "Hot cakes",
        description:
          "Tres hot cakes esponjosos de la casa servidos con miel de maple, mantequilla y plátano en rodajas. Se preparan al momento y se acompañan de café de olla o leche. Puedes pedirlos con fresas, nuez o chocolate caliente como extra; contiene gluten, huevo y lácteos.",
        price: 7000,
      },
      {
        id: "seed-sazon-ale-desayunos-licuado",
        name: "Licuado de plátano",
        description:
          "Licuado de 16 oz preparado con plátano maduro, leche entera o deslactosada, avena y un toque de canela. Textura cremosa y sin azúcar añadida; puedes pedirlo con leche vegetal o menos espeso. Acompaña bien los hot cakes y los molletes.",
        price: 4500,
      },
    ],
    services: [],
  },
  {
    businessName: "La Hojarasca",
    category: "food",
    products: [
      {
        id: "seed-hojarasca-ensalada-casa",
        name: "Ensalada de la casa",
        description:
          "Ensalada completa con mezcla de lechugas, pollo a la parrilla en tiras, pepino, jitomate cherry, zanahoria rallada, maíz y aderezo de la casa (puede ser ranch, vinagreta o mostaza-miel). Porción grande para una comida ligera; puedes agregar aguacate o queso panela. Se sirve con totopos aparte.",
        price: 9500,
      },
      {
        id: "seed-hojarasca-sandwich-pollo",
        name: "Sándwich de pollo",
        description:
          "Sándwich en pan artesanal de masa madre con pollo deshebrado, queso manchego, lechuga, jitomate y mayonesa casera, acompañado de papas fritas de la casa. Se sirve caliente y prensado; puedes pedirlo sin mayonesa o con chile habanero aparte. Contiene gluten y lácteos.",
        price: 8500,
      },
      {
        id: "seed-hojarasca-jugo-verde",
        name: "Jugo verde",
        description:
          "Jugo verde de 16 oz licuado al momento con nopal, piña, apio, pepino, espinaca y jugo de limón, sin azúcar añadida ni conservadores. Refrescante y lleno de fibra; puedes pedirlo sin piña o con jengibre extra. Se sirve bien frío, con hielo aparte si lo prefieres.",
        price: 4000,
      },
    ],
    services: [],
  },
  {
    businessName: "Lonchería Sofía",
    category: "food",
    products: [
      {
        id: "seed-loncheria-sofia-torta-milanesa",
        name: "Torta de milanesa",
        description:
          "Torta en bolillo dorado con milanesa de res empanizada y crujiente, aguacate, queso amarillo, jitomate, cebolla y chiles en vinagre, más mayonesa y mostaza al gusto. Se prensa a la plancha hasta que el queso se derrite. Porción abundante para una comida; puedes pedir la milanesa de pollo o sin picante.",
        price: 7500,
      },
      {
        id: "seed-loncheria-sofia-sincronizada",
        name: "Sincronizada",
        description:
          "Tortilla de harina doblada y tostada a la plancha, rellena de jamón de pavo y queso Oaxaca derretido, con salsa verde o roja aparte. Se corta en dos mitades y se sirve con papas fritas. Puedes agregar jitomate, aguacate o piña; lista en pocos minutos, ideal para llevar.",
        price: 6000,
      },
      {
        id: "seed-loncheria-sofia-refresco",
        name: "Refresco",
        description:
          "Lata de 355 ml de refresco de cola bien frío, servido con hielo por separado si lo prefieres. Acompaña cualquiera de las tortas, hamburguesas o sincronizadas de la casa. También hay opción sin azúcar; pregunta por los sabores disponibles.",
        price: 2500,
      },
      {
        id: "seed-loncheria-sofia-hamburguesa",
        name: "Hamburguesa clásica",
        description:
          "Hamburguesa clásica de res con queso amarillo, lechuga, jitomate, cebolla y aderezo de la casa en pan esponjoso, acompañada de papas a la francesa. Carne jugosa preparada al momento; puedes pedirla sencilla o con tocino y champiñones extra. Contiene gluten y lácteos.",
        price: 9500,
      },
      {
        id: "seed-loncheria-sofia-flan",
        name: "Flan napolitano",
        description:
          "Porción individual de flan napolitano de la casa, cremoso y bañado en caramelo de piloncillo, servido frío. Preparado con leche y huevo, sin conservadores. Pídelo para llevar o para acompañar la comida; también hay versión con rompope para temporada.",
        price: 4000,
      },
    ],
    services: [],
  },
  {
    businessName: "Monchis Food",
    category: "food",
    products: [
      {
        id: "seed-monchis-hamburguesa",
        name: "Hamburguesa clásica",
        description:
          "Hamburguesa de res a la parrilla con doble queso cheddar, lechuga, jitomate y salsa especial de la casa, acompañada de papas a la francesa. Carne de 140 g cocida al término solicitado; puedes agregar bacon, jalapeños o aguacate. Contiene gluten y lácteos.",
        price: 11000,
      },
      {
        id: "seed-monchis-papas",
        name: "Papas a la francesa",
        description:
          "Porción individual de papas a la francesa corte grueso, fritas al momento y sazonadas con sal de mar y pimentón dulce. Crujientes por fuera y suaves por dentro; se sirven con cátsup y crema para dipear. Puedes pedirlas con queso fundido o chile toreado como extra.",
        price: 4500,
      },
      {
        id: "seed-monchis-malteada",
        name: "Malteada",
        description:
          "Malteada de 16 oz preparada con helado artesanal y leche, batida a mano hasta obtener una textura espesa. Sabores disponibles: chocolate, vainilla o fresa; puedes combinarlos. Se sirve con popote y cucharita, sin colorantes artificiales. Contiene lácteos.",
        price: 5500,
      },
    ],
    services: [],
  },
  {
    businessName: "Pollos Camperos El Gordo",
    category: "food",
    products: [
      {
        id: "seed-pollos-gordo-pollo-entero",
        name: "Pollo entero asado",
        description:
          "Pollo entero asado al carbón o al horno, marinado 12 horas con achiote, naranja agria y especias de la casa, hasta quedar jugoso por dentro y dorado por fuera.\nIncluye:\n• Tortillas de maíz hechas a mano\n• Salsas roja y verde, cebollitas asadas y limón\n• Opción de pedirlo para recoger o comer en el local\nIdeal para compartir entre 4 o 5 personas; avisa con anticipación si lo quieres para una hora específica.",
        price: 22000,
      },
      {
        id: "seed-pollos-gordo-medio-pollo",
        name: "Medio pollo asado",
        description:
          "Medio pollo asado con el mismo marinado de la casa, acompañado de tortillas de maíz, salsa roja, salsa verde y limón. Porción abundante para 2 personas o una comida completa. Se sirve caliente recién salido del asador; puedes pedirlo para llevar o comer en el local.",
        price: 12000,
      },
      {
        id: "seed-pollos-gordo-arroz",
        name: "Complemento de arroz",
        description:
          "Porción individual de arroz blanco al vapor sazonado con caldo de pollo y verduras, ideal para acompañar el pollo asado. Textura suelta y ligera, con un toque de perejil. También disponible con arroz rojo si lo prefieres; pregunta al ordenar.",
        price: 3000,
      },
      {
        id: "seed-pollos-gordo-refresco",
        name: "Refresco",
        description:
          "Lata de 355 ml de refresco de cola o naranja, bien fría, para acompañar el pollo asado. Servida con hielo y limón aparte si lo deseas. También hay opción sin azúcar y agua natural embotellada.",
        price: 2500,
      },
    ],
    services: [],
  },
  {
    businessName: "Repostería La Dulce",
    category: "food",
    products: [
      {
        id: "seed-reposteria-dulce-pastel-chocolate",
        name: "Pastel de chocolate",
        description:
          "Pastel entero de chocolate de 20 cm de diámetro, con bizcocho húmedo de cacao, relleno de ganache de chocolate semiamargo y cubierta de crema batida con chispas de chocolate. Sirve aproximadamente 10 porciones. Se elabora bajo pedido; para dedicatoria o velas indícalo al hacer el pedido con anticipación.",
        price: 25000,
      },
      {
        id: "seed-reposteria-dulce-concha-vainilla",
        name: "Concha de vainilla",
        description:
          "Concha recién horneada de masa dulce esponjosa con costra crujiente de azúcar y vainilla, de tamaño grande. Se vende por pieza individual y se recomienda consumir el mismo día. Contiene gluten, leche y huevo. También hay concha de chocolate y rellena de nata.",
        price: 2500,
      },
      {
        id: "seed-reposteria-dulce-galletas-nuez",
        name: "Galletas de nuez",
        description:
          "Paquete de seis galletas artesanales de nuez y mantequilla, horneadas por tandas pequeñas para mantener su textura crujiente y su aroma. Se empacan en bolsa sellada para llevar; contienen nuez, gluten y lácteos. Ideales con café o para regalar.",
        price: 6000,
      },
    ],
    services: [],
  },
  {
    businessName: 'Tacos "El Profe"',
    category: "food",
    products: [
      {
        id: "seed-tacos-profe-pastor",
        name: "Taco de pastor",
        description:
          "Taco de carne al pastor marinada con achiote y especias, asada en trompo y servida con piña fresca, cebolla picada y cilantro sobre tortilla de maíz hecha a mano. Se sirve con limón y salsa verde o roja; pide la salsa aparte si lo prefieres. Porción individual, puedes pedir varios tacos.",
        price: 2500,
      },
      {
        id: "seed-tacos-profe-suadero",
        name: "Taco de suadero",
        description:
          "Taco de suadero de res confitado lentamente, picado al momento y servido con cebolla, cilantro y una pizca de sal sobre tortilla de maíz. Carne suave y jugosa; se acompaña de limón, salsa tatemada y rábano. Puedes pedirlo con doble tortilla o sin cebolla.",
        price: 2800,
      },
      {
        id: "seed-tacos-profe-quesadillas",
        name: "Orden de quesadillas",
        description:
          "Orden de tres quesadillas de tortilla de maíz o harina, rellenas de queso Oaxaca derretido a la plancha. Se sirven con salsa verde, crema y guarnición de lechuga; puedes agregar carne al pastor, suadero o champiñones por separado. Porción ideal para compartir o cenar ligero.",
        price: 7000,
      },
      {
        id: "seed-tacos-profe-horchata",
        name: "Agua de horchata",
        description:
          "Vaso de 12 oz (355 ml) de agua de horchata preparada con arroz, leche, canela y un toque de vainilla, sin conservadores. Cremosa, ligeramente dulce y bien fría; se sirve con hielo. También hay opción con café o sin lácteos; pregunta por disponibilidad.",
        price: 2500,
      },
    ],
    services: [],
  },
  {
    businessName: "Tamales Doña Alicia",
    category: "food",
    products: [
      {
        id: "seed-tamales-alicia-rajas",
        name: "Tamal de rajas",
        description:
          "Tamal de masa de maíz batida relleno de rajas de chile poblano con queso y salsa verde, envuelto en hoja de plátano y cocido al vapor. Se sirve caliente con crema y queso fresco aparte. Contiene lácteos; también hay versión sin queso si la pides con anticipación.",
        price: 2500,
      },
      {
        id: "seed-tamales-alicia-mole",
        name: "Tamal de mole",
        description:
          "Tamal de masa de maíz relleno de pollo deshebrado y mole poblano casero, envuelto en hoja de plátano y cocido al vapor. Se sirve caliente con arroz y tortillas si lo pides como plato fuerte. Contiene chocolate y puede contener trazas de nuez; porción abundante.",
        price: 2800,
      },
      {
        id: "seed-tamales-alicia-atole",
        name: "Atole de vainilla",
        description:
          "Vaso de 12 oz (355 ml) de atole de vainilla preparado con maíz nixtamalizado, leche, canela y piloncillo, espeso y servido bien caliente. Acompaña perfecto los tamales de rajas o de mole. Puedes pedirlo de chocolate o arroz; sin conservadores.",
        price: 3000,
      },
    ],
    services: [],
  },
  {
    businessName: "Lavandería León",
    category: "trades",
    products: [],
    services: [
      {
        id: "seed-lavanderia-leon-lavado-kilo",
        name: "Lavado por kilo",
        description:
          "Servicio de lavado por kilo con detergente biodegradable y suavizante incluido. La ropa se clasifica por color, se lava en ciclo delicado o normal según la prenda y se entrega doblada en bolsa individual. Tiempo de entrega: 24 a 48 horas; servicio exprés disponible con costo adicional. No incluye prendas de piel, plumas o tintorería.",
        basePrice: 3500,
      },
      {
        id: "seed-lavanderia-leon-edredon",
        name: "Lavado de edredón",
        description:
          "Lavado profesional de edredón matrimonial (hasta 200 × 230 cm) en máquina de tambor grande, con ciclo especial para plumón o fibra sintética. Incluye secado completo, cepillado y doblado dentro de bolsa protectora. Se recomienda revisar etiquetas de cuidado; no lavamos edredones de plumas naturales sin autorización previa. Entrega en 48 horas.",
        basePrice: 12000,
      },
      {
        id: "seed-lavanderia-leon-planchado",
        name: "Planchado por pieza",
        description:
          "Planchado profesional por pieza de camisa o blusa, con vapor y almidonado ligero opcional. Cada prenda se revisa antes de planchar, se cuelga en gancho o se dobla según lo prefieras y se entrega en bolsa transparente. No incluye lavado; puedes agregarlo como servicio separado. Listo en 24 horas.",
        basePrice: 2000,
      },
    ],
  },
];

export const BUSINESS_NORMALIZATION = [
  {
    businessName: "Comida Casera Riquísima",
    phone: "+52 487 405 9475",
    address: "Calle Vallejo #18, Zona Centro, Rioverde, San Luis Potosí",
  },
  {
    businessName: "Comida Casera con Sabor a Perú",
    phone: "+52 487 100 0003",
    address: "Calle Hidalgo #120, Zona Centro, Rioverde, San Luis Potosí",
  },
  {
    businessName: "Desayunos La Estación",
    phone: "+52 487 107 8749",
    address: "Calle Madero #50, Zona Centro, Rioverde, San Luis Potosí",
  },
  {
    businessName: "El Sazón de Ale",
    phone: "+52 487 104 6350",
    address: "Calle Juárez Sur #506, Zona Centro, Rioverde, San Luis Potosí",
  },
  {
    businessName: "El Sazón de Ale — Desayunos",
    phone: "+52 487 117 9069",
    address: "Calle Juárez Sur #506, Zona Centro, Rioverde, San Luis Potosí",
  },
  {
    businessName: "La Hojarasca",
    phone: "+52 487 100 0010",
    address: "Calle Hidalgo #220, Zona Centro, Rioverde, San Luis Potosí",
  },
  {
    businessName: "Lavandería León",
    phone: "+52 487 134 5295",
    address: "Calle Hidalgo #210, Zona Centro, Rioverde, San Luis Potosí",
  },
  {
    businessName: "Lonchería Sofía",
    phone: "+52 487 100 0005",
    address: "Calle Morelos #45, Zona Centro, Rioverde, San Luis Potosí",
  },
  {
    businessName: "Monchis Food",
    phone: "+52 487 100 0004",
    address: "Av. Juárez #300, Zona Centro, Rioverde, San Luis Potosí",
  },
  {
    businessName: "Pollos Camperos El Gordo",
    phone: "+52 487 274 8888",
    address: "Av. Juárez #210, Zona Centro, Rioverde, San Luis Potosí",
  },
  {
    businessName: "Repostería La Dulce",
    phone: "+52 487 321 0969",
    address: "Calle Río Verde #115, Zona Centro, Rioverde, San Luis Potosí",
  },
  {
    businessName: 'Tacos "El Profe"',
    phone: "+52 487 235 6702",
    address: "Calle Zacatecas #115, Col. San Rafael, Rioverde, San Luis Potosí",
  },
  {
    businessName: "Tamales Doña Alicia",
    phone: "+52 487 100 3132",
    address: "Calle Vallejo #32, Zona Centro, Rioverde, San Luis Potosí",
  },
];

export const TRADES_CATALOG = [
  {
    accountId: "dev-trade-electricidad",
    email: "dev+trade-electricidad@aqui-suena.test",
    businessId: "seed-biz-electricidad-rangel",
    name: "Electricidad Rangel",
    subcategory: "electrician",
    phone: "+52 487 118 2043",
    address: "Calle Galeana #132, Zona Centro, Rioverde, San Luis Potosí",
    delivery: true,
    hours: { openMinute: 480, closeMinute: 1080 },
    tagline: "Electricidad y mantenimiento",
    palette: "electrician",
    services: [
      {
        id: "seed-svc-electricidad-rangel-contactos",
        name: "Instalación de contactos y apagadores",
        description:
          "Instalación o reemplazo de contactos, apagadores y revisión del cableado en interiores de casa o local comercial. El precio incluye mano de obra y revisión con probador de voltaje; los materiales (placas, contactos, cable) se cotizan aparte o los puede proporcionar el cliente. Trabajo limpio, con protección de áreas y pruebas de funcionamiento al terminar. Duración estimada: 2 a 4 horas según el número de puntos.",
        basePrice: 45000,
        workEntry: {
          id: "seed-work-electricidad-rangel-contactos",
          title: "Instalación de contactos y apagadores",
          description: "Trabajo en interiores con material proporcionado por el cliente.",
        },
      },
      {
        id: "seed-svc-electricidad-rangel-cortocircuitos",
        name: "Reparación de cortocircuitos",
        description:
          "Diagnóstico y reparación de cortocircuitos, sobrecargas o fallas eléctricas en instalaciones residenciales y comerciales. Se revisa el tablero, se localiza la falla con equipo de medición y se propone la reparación antes de intervenir. Precio a cotizar según el diagnóstico y los materiales necesarios; incluye visita de valoración y garantía de 30 días en la mano de obra. Atención de urgencias según disponibilidad.",
        basePrice: null,
        workEntry: {
          id: "seed-work-electricidad-rangel-cortocircuitos",
          title: "Reparación de cortocircuitos",
          description: "Diagnóstico de falla y reparación de cableado.",
        },
      },
      {
        id: "seed-svc-electricidad-rangel-tablero",
        name: "Instalación de tablero eléctrico",
        description:
          "Instalación o reemplazo de tablero eléctrico completo, con acomodo de protecciones termomagnéticas, conexión a tierra y pruebas de carga. Se revisa la capacidad contratada y se sugiere la distribución de circuitos para la instalación actual. Precio a cotizar según capacidad, número de polos y material requerido; incluye mano de obra y pruebas, no incluye el equipo principal salvo indicación en la cotización.",
        basePrice: null,
        workEntry: {
          id: "seed-work-electricidad-rangel-tablero",
          title: "Instalación de tablero eléctrico",
          description: "Montaje de tablero y conexión de circuitos.",
        },
      },
    ],
  },
  {
    accountId: "dev-trade-plomeria",
    email: "dev+trade-plomeria@aqui-suena.test",
    businessId: "seed-biz-plomeria-buen-cano",
    name: "Plomería El Buen Caño",
    subcategory: "plumber",
    phone: "+52 487 119 3074",
    address: "Calle Aldama #87, Zona Centro, Rioverde, San Luis Potosí",
    delivery: true,
    hours: { openMinute: 480, closeMinute: 1140 },
    tagline: "Plomería y urgencias",
    palette: "plumber",
    services: [
      {
        id: "seed-svc-plomeria-buen-cano-fugas",
        name: "Reparación de fugas",
        description:
          "Detección y reparación de fugas en tuberías de agua, llaves, conexiones y sanitarios. Se localiza la fuga con prueba de presión o inspección visual, se reemplazan las piezas dañadas y se verifica que no queden escurrimientos. Precio cerrado por mano de obra para reparaciones estándar; materiales aparte. Incluye limpieza del área y recomendaciones para evitar futuras filtraciones. Garantía de 30 días.",
        basePrice: 40000,
        workEntry: {
          id: "seed-work-plomeria-buen-cano-fugas",
          title: "Reparación de fugas",
          description: "Detección de fuga y cambio de conexiones dañadas.",
        },
      },
      {
        id: "seed-svc-plomeria-buen-cano-drenaje",
        name: "Destape de drenaje",
        description:
          "Destape de drenaje de cocina, baño o lavadero con equipo manual o eléctrico, según el grado de obstrucción. Incluye revisión de sifones y trampa, retiro de residuos y prueba de flujo al terminar. Si el problema está en la línea principal o requiere cámara de inspección, se informa antes de continuar. Precio fijo para destapes estándar; no incluye reparación de tubería dañada.",
        basePrice: 55000,
        workEntry: {
          id: "seed-work-plomeria-buen-cano-drenaje",
          title: "Destape de drenaje",
          description: "Destape de línea de drenaje en cocina o baño.",
        },
      },
      {
        id: "seed-svc-plomeria-buen-cano-calentador",
        name: "Instalación de calentador",
        description:
          "Instalación de calentador de agua de gas o eléctrico, con conexión de agua y gas, sellado de roscas, pruebas de presión y encendido. Se revisa la ventilación y las condiciones del espacio antes de montar el equipo. Precio a cotizar según el tipo de calentador, capacidad y materiales requeridos; no incluye el calentador salvo que se indique en la cotización. Incluye recomendaciones de uso seguro.",
        basePrice: null,
        workEntry: {
          id: "seed-work-plomeria-buen-cano-calentador",
          title: "Instalación de calentador",
          description: "Instalación y conexión de calentador de agua.",
        },
      },
    ],
  },
  {
    accountId: "dev-trade-carpinteria",
    email: "dev+trade-carpinteria@aqui-suena.test",
    businessId: "seed-biz-carpinteria-don-chuy",
    name: "Carpintería Don Chuy",
    subcategory: "carpenter",
    phone: "+52 487 120 4416",
    address: "Calle 5 de Mayo #214, Col. Santa María, Rioverde, San Luis Potosí",
    delivery: false,
    hours: { openMinute: 540, closeMinute: 1080 },
    tagline: "Carpintería a medida",
    palette: "carpenter",
    services: [
      {
        id: "seed-svc-carpinteria-don-chuy-puerta",
        name: "Puerta de madera a medida",
        description:
          "Fabricación e instalación de puerta de madera a medida para interior o exterior, con marco, bisagras y cerradura básica. Se toma medida en sitio, se elige acabado y se instala con ajuste de nivel y sellado. Precio a cotizar según medidas, tipo de madera y herrajes; incluye mano de obra y transporte dentro de Rioverde. Tiempo estimado de fabricación: 5 a 7 días hábiles.",
        basePrice: null,
        workEntry: {
          id: "seed-work-carpinteria-don-chuy-puerta",
          title: "Puerta de madera a medida",
          description: "Fabricación de puerta con medidas del cliente.",
        },
      },
      {
        id: "seed-svc-carpinteria-don-chuy-repisa",
        name: "Repisa flotante",
        description:
          "Diseño, fabricación e instalación de repisa flotante de madera con soporte oculto, ideal para sala, cocina o recámara. Se ajusta a las medidas solicitadas y se aplica laca o barniz protector en el acabado elegido. Precio a cotizar según longitud, grosor y tipo de madera; incluye anclaje a muro y nivelación. Tiempo de entrega aproximado: 3 a 5 días hábiles.",
        basePrice: null,
        workEntry: {
          id: "seed-work-carpinteria-don-chuy-repisa",
          title: "Repisa flotante",
          description: "Fabricación e instalación de repisa de madera.",
        },
      },
      {
        id: "seed-svc-carpinteria-don-chuy-muebles",
        name: "Reparación de muebles",
        description:
          "Reparación de muebles de madera: ajuste de cajones y puertas, refuerzo de estructura, pegado de uniones, lijado y retoque de acabado. Se revisa la pieza en sitio o en taller para determinar la causa del daño y la solución. Precio a cotizar según diagnóstico y material; no incluye tapizado ni cambio completo de piezas. Garantía de 30 días en la reparación.",
        basePrice: null,
        workEntry: {
          id: "seed-work-carpinteria-don-chuy-muebles",
          title: "Reparación de muebles",
          description: "Reparación de estructura y acabados de muebles.",
        },
      },
    ],
  },
  {
    accountId: "dev-trade-pintura",
    email: "dev+trade-pintura@aqui-suena.test",
    businessId: "seed-biz-pinturas-brocha-feliz",
    name: "Pinturas La Brocha Feliz",
    subcategory: "painter",
    phone: "+52 487 121 5528",
    address: "Calle Zaragoza #61, Zona Centro, Rioverde, San Luis Potosí",
    delivery: true,
    hours: { openMinute: 480, closeMinute: 1020 },
    tagline: "Pintura y acabados",
    palette: "painter",
    services: [
      {
        id: "seed-svc-pinturas-brocha-feliz-cuarto",
        name: "Pintura de cuarto (hasta 20 m²)",
        description:
          "Pintura de muros y plafón de un cuarto de hasta 20 m², incluye material (pintura vinílica de primera calidad, sellador y cinta) y mano de obra.\nEl servicio contempla:\n• Resane menor, lijado y limpieza de superficies\n• Dos capas de pintura con protección de piso y muebles\n• Retiro de cinta y limpieza final del área\nPrecio cerrado por cuarto estándar; colores obscuros o más de dos tonos se cotizan aparte. Duración: 1 a 2 días.",
        basePrice: 280000,
        workEntry: {
          id: "seed-work-pinturas-brocha-feliz-cuarto",
          title: "Pintura de cuarto",
          description: "Preparación de superficie y pintura de muros y plafón.",
        },
      },
      {
        id: "seed-svc-pinturas-brocha-feliz-fachada",
        name: "Resane y pintura de fachada",
        description:
          "Resane de muros exteriores, sellado de grietas menores y aplicación de pintura para exterior con protección contra humedad y sol. Se evalúa el estado de la superficie y se sugiere el sistema de pintura adecuado según el material (aplanado, tabique o concreto). Precio a cotizar según superficie, altura y material; incluye limpieza y protección de áreas al terminar.",
        basePrice: null,
        workEntry: {
          id: "seed-work-pinturas-brocha-feliz-fachada",
          title: "Resane y pintura de fachada",
          description: "Resane de muros y aplicación de pintura exterior.",
        },
      },
      {
        id: "seed-svc-pinturas-brocha-feliz-rejas",
        name: "Pintura de rejas y herrería",
        description:
          "Limpieza, lijado y pintura de rejas, protecciones y estructuras metálicas con esmalte sintético anticorrosivo en el color elegido. Se retira óxido suelto, se aplica convertidor donde es necesario y dos capas de acabado. Precio a cotizar según número de piezas, tamaño y estado de la herrería; no incluye soldadura estructural ni reparación de piezas faltantes.",
        basePrice: null,
        workEntry: {
          id: "seed-work-pinturas-brocha-feliz-rejas",
          title: "Pintura de rejas y herrería",
          description: "Limpieza y pintura de rejas y estructuras metálicas.",
        },
      },
    ],
  },
  {
    accountId: "dev-trade-herreria",
    email: "dev+trade-herreria@aqui-suena.test",
    businessId: "seed-biz-herrero-el-yunque",
    name: "Herrero El Yunque",
    subcategory: "welder",
    phone: "+52 487 122 6639",
    address: "Calle Francisco I. Madero #330, Col. San José, Rioverde, San Luis Potosí",
    delivery: false,
    hours: { openMinute: 540, closeMinute: 1020 },
    tagline: "Herrería y soldadura",
    palette: "welder",
    services: [
      {
        id: "seed-svc-herrero-el-yunque-porton",
        name: "Portón de hierro",
        description:
          "Fabricación e instalación de portón de hierro a medida para acceso vehicular o peatonal, con diseño a elegir, bisagras reforzadas y cerradura para candado. Se toma medida en sitio y se aplica esmalte anticorrosivo en el color solicitado. Precio a cotizar según medidas, calibre del material y tipo de apertura (abatible o corredizo). Tiempo de fabricación: 1 a 2 semanas.",
        basePrice: null,
        workEntry: {
          id: "seed-work-herrero-el-yunque-porton",
          title: "Portón de hierro",
          description: "Fabricación de portón con medidas del cliente.",
        },
      },
      {
        id: "seed-svc-herrero-el-yunque-protecciones",
        name: "Protecciones para ventanas",
        description:
          "Fabricación e instalación de protecciones metálicas para ventanas y puertas, con barrotes o malla según el nivel de seguridad requerido. Se mide en sitio, se fija con anclas expansivas y se pinta con esmalte anticorrosivo. Precio a cotizar según medidas, calibre y diseño; incluye mano de obra e instalación. Tiempo de entrega aproximado: 5 a 7 días hábiles.",
        basePrice: null,
        workEntry: {
          id: "seed-work-herrero-el-yunque-protecciones",
          title: "Protecciones para ventanas",
          description: "Fabricación e instalación de protecciones metálicas.",
        },
      },
      {
        id: "seed-svc-herrero-el-yunque-reja",
        name: "Reparación de reja",
        description:
          "Reparación de reja o estructura metálica con soldadura, refuerzo de uniones, enderezado y retoque de pintura anticorrosiva. Se evalúa el daño en sitio y se recomienda reparar o reemplazar secciones según el estado del metal. Precio a cotizar según diagnóstico y material; incluye mano de obra y prueba de resistencia. No incluye trabajos de albañilería.",
        basePrice: null,
        workEntry: {
          id: "seed-work-herrero-el-yunque-reja",
          title: "Reparación de reja",
          description: "Reparación de reja con soldadura y refuerzo.",
        },
      },
    ],
  },
  {
    accountId: "dev-trade-climas",
    email: "dev+trade-climas@aqui-suena.test",
    businessId: "seed-biz-climas-del-centro",
    name: "Climas del Centro",
    subcategory: "hvac",
    phone: "+52 487 123 7741",
    address: "Av. Juárez #418, Zona Centro, Rioverde, San Luis Potosí",
    delivery: true,
    hours: { openMinute: 540, closeMinute: 1080 },
    tagline: "Clima y refrigeración",
    palette: "hvac",
    services: [
      {
        id: "seed-svc-climas-centro-minisplit",
        name: "Instalación de minisplit",
        description:
          "Instalación de minisplit de 1 a 2 toneladas, con montaje de unidad interior y exterior, perforación de muro, conexión de tubería autorrefrigerante, drenaje y pruebas de vacío y funcionamiento. Se revisa la ubicación para un flujo de aire adecuado y la conexión eléctrica disponible. Precio a cotizar según el equipo, la distancia entre unidades y el material requerido; no incluye el equipo salvo indicación en la cotización.",
        basePrice: null,
        workEntry: {
          id: "seed-work-climas-centro-minisplit",
          title: "Instalación de minisplit",
          description: "Montaje de equipo y conexión de instalación.",
        },
      },
      {
        id: "seed-svc-climas-centro-mantenimiento",
        name: "Mantenimiento de aire acondicionado",
        description:
          "Limpieza y mantenimiento preventivo de aire acondicionado tipo minisplit: lavado de filtros, serpentín interior y exterior, revisión de drenaje, medición de presión y temperatura y prueba de funcionamiento. Ayuda a mejorar el rendimiento y a prolongar la vida del equipo. Duración aproximada: 1 a 2 horas por equipo; incluye mano de obra y productos de limpieza. Refacciones o carga de gas se cotizan aparte.",
        basePrice: 95000,
        workEntry: {
          id: "seed-work-climas-centro-mantenimiento",
          title: "Mantenimiento de aire acondicionado",
          description: "Limpieza de filtros, serpentín y revisión de carga.",
        },
      },
      {
        id: "seed-svc-climas-centro-gas",
        name: "Carga de gas",
        description:
          "Revisión de presión y carga de gas refrigerante para equipos de aire acondicionado, con detección de fugas y verificación de conexiones antes de recargar. Se mide la carga necesaria según el equipo y se prueba el enfriamiento al terminar. Precio a cotizar según el tipo de gas, la cantidad requerida y si hay que reparar una fuga. Incluye mano de obra; el refrigerante se cobra según consumo.",
        basePrice: null,
        workEntry: {
          id: "seed-work-climas-centro-gas",
          title: "Carga de gas",
          description: "Revisión de presión y carga de gas refrigerante.",
        },
      },
    ],
  },
];

export const LAUNDRY_WORK_ENTRIES = [
  {
    id: "seed-work-lavanderia-leon-lavado-kilo",
    businessName: "Lavandería León",
    serviceName: "Lavado por kilo",
    title: "Lavado por kilo",
    description: "Ropa lavada y doblada, lista para entrega.",
    workDescription: "Carga de ropa en lavadora y doblado para entrega.",
  },
  {
    id: "seed-work-lavanderia-leon-edredon",
    businessName: "Lavandería León",
    serviceName: "Lavado de edredón",
    title: "Lavado de edredón",
    description: "Edredón matrimonial lavado y doblado.",
    workDescription: "Lavado de edredón matrimonial y secado.",
  },
  {
    id: "seed-work-lavanderia-leon-planchado",
    businessName: "Lavandería León",
    serviceName: "Planchado por pieza",
    title: "Planchado por pieza",
    description: "Camisa o blusa planchada y doblada.",
    workDescription: "Planchado de camisa o blusa y doblado.",
  },
];

const TRADE_SUBCATEGORIES = new Set([
  "electrician",
  "plumber",
  "mason",
  "carpenter",
  "painter",
  "welder",
  "locksmith",
  "hvac",
  "gardener",
  "mechanic",
  "cleaning",
  "laundry",
  "pest-control",
  "other-trade",
]);

const TRADE_LABELS = {
  electrician: "electrician",
  plumber: "plumber",
  carpenter: "carpenter",
  painter: "painter",
  welder: "welder",
  hvac: "HVAC technician",
  laundry: "laundry service",
};

const PRODUCT_STYLES = {
  food: "Professional food photography, natural window light, shallow depth of field, rustic wooden table, no text, no people, no hands, square composition, appetizing.",
  dessert:
    "Professional dessert photography, natural window light, shallow depth of field, no text, no people, no hands, square composition, appetizing.",
  beverage:
    "Professional beverage photography, natural window light, shallow depth of field, no text, no people, no hands, square composition, refreshing.",
};

const DRINK_WORDS = [
  "agua",
  "café",
  "cafe",
  "jugo",
  "licuado",
  "refresco",
  "malteada",
  "atole",
  "chicha",
];
const DESSERT_WORDS = ["pastel", "flan", "galleta", "concha", "postre", "helado", "pay"];

export const DETAIL_PHOTO_VARIANTS = 3;

const PRODUCT_VARIANT_PROMPTS = {
  1: "",
  2: "Alternate angle, closer composition, different plating and background details.",
  3: "Side angle, wider composition, varied props and garnish, same dish.",
};

const WORK_VARIANT_PROMPTS = {
  1: "",
  2: "Alternate angle, closer framing on the tools and finished detail.",
  3: "Wider angle showing more of the workspace and the finished work.",
};

function variantImageId(baseId, variant) {
  return variant === 1 ? baseId : `${baseId}-${variant}`;
}

export function seededUuid(seed) {
  const hex = createHash("sha256").update(seed).digest("hex");

  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function productAssetPath(productId) {
  return `.dev/staging-seed-assets/products/${productId}.jpg`;
}

export function workAssetPath(workEntryId) {
  return `.dev/staging-seed-assets/work/${workEntryId}.jpg`;
}

export function flyerAssetPath(businessId) {
  return `.dev/staging-seed-assets/flyers/${businessId}.jpg`;
}

function productStyle(name) {
  const lower = name.toLocaleLowerCase("es-MX");

  if (DRINK_WORDS.some((word) => lower.includes(word))) return "beverage";
  if (DESSERT_WORDS.some((word) => lower.includes(word))) return "dessert";

  return "food";
}

function productPrompt(product, variant = 1) {
  const description = product.description === null ? "" : ` ${product.description}.`;

  const variantPrompt = PRODUCT_VARIANT_PROMPTS[variant] ?? "";

  return `Product photo of "${product.name}".${description} ${PRODUCT_STYLES[productStyle(product.name)]}${variantPrompt.length > 0 ? ` ${variantPrompt}` : ""}`;
}

function workPrompt(trade, serviceName, description, variant = 1) {
  const label = TRADE_LABELS[trade] ?? trade;

  const variantPrompt = WORK_VARIANT_PROMPTS[variant] ?? "";

  return `Documentary photo of ${label} work: "${serviceName}". ${description} Close-up of hands, tools and materials, no identifiable faces, no text, natural light, realistic, landscape composition.${variantPrompt.length > 0 ? ` ${variantPrompt}` : ""}`;
}

export function imageEntries() {
  const products = [];
  const work = [];
  const flyers = [];

  for (const entry of SEED_CATALOG) {
    for (const product of entry.products) {
      for (let variant = 1; variant <= DETAIL_PHOTO_VARIANTS; variant += 1) {
        const id = variantImageId(product.id, variant);

        products.push({
          kind: "product",
          id,
          productId: product.id,
          variant,
          businessName: entry.businessName,
          name: product.name,
          assetPath: productAssetPath(id),
          prompt: productPrompt(product, variant),
          width: 1024,
          height: 1024,
        });
      }
    }
  }

  for (const entry of TRADES_CATALOG) {
    for (const service of entry.services) {
      for (let variant = 1; variant <= DETAIL_PHOTO_VARIANTS; variant += 1) {
        const id = variantImageId(service.workEntry.id, variant);

        work.push({
          kind: "work",
          id,
          workEntryId: service.workEntry.id,
          variant,
          businessId: entry.businessId,
          businessName: entry.name,
          trade: entry.subcategory,
          serviceName: service.name,
          assetPath: workAssetPath(id),
          prompt: workPrompt(
            entry.subcategory,
            service.name,
            service.workEntry.description,
            variant,
          ),
          width: 1024,
          height: 768,
        });
      }
    }

    const hero = entry.services[0];

    flyers.push({
      kind: "flyer",
      id: entry.businessId,
      businessId: entry.businessId,
      businessName: entry.name,
      subcategory: entry.subcategory,
      tagline: entry.tagline,
      palette: entry.palette,
      phone: entry.phone,
      address: entry.address,
      delivery: entry.delivery,
      hours: entry.hours,
      services: entry.services.map((service) => ({
        name: service.name,
        basePrice: service.basePrice,
      })),
      assetPath: flyerAssetPath(entry.businessId),
      heroAssetPath: hero === undefined ? null : workAssetPath(hero.workEntry.id),
      width: 1024,
      height: 1536,
    });
  }

  for (const entry of LAUNDRY_WORK_ENTRIES) {
    for (let variant = 1; variant <= DETAIL_PHOTO_VARIANTS; variant += 1) {
      const id = variantImageId(entry.id, variant);

      work.push({
        kind: "work",
        id,
        workEntryId: entry.id,
        variant,
        businessName: entry.businessName,
        trade: "laundry",
        serviceName: entry.serviceName,
        assetPath: workAssetPath(id),
        prompt: workPrompt("laundry", entry.serviceName, entry.workDescription, variant),
        width: 1024,
        height: 768,
      });
    }
  }

  return { products, work, flyers };
}

function text(value) {
  return typeof value === "string" && value.trim().length > 0 && value === value.trim();
}

function addressProblem(address) {
  if (!text(address)) return "address is required";
  if (!/#\d+/.test(address)) return "address needs a street number";
  if (!address.includes("Rioverde")) return "address needs the city";
  if (!address.includes("San Luis Potosí")) return "address needs the state";
  if (address.split(",").length < 4) return "address needs street, colonia, city and state";

  return null;
}

function phoneProblem(phone) {
  return /^\+52 \d{3} \d{3} \d{4}$/.test(phone) ? null : "phone must use +52 XXX XXX XXXX";
}

export function normalizationProblems(normalization = BUSINESS_NORMALIZATION) {
  const problems = [];
  const names = new Set();

  for (const entry of normalization) {
    if (names.has(entry.businessName)) {
      problems.push(`duplicate normalization: ${entry.businessName}`);
    }

    names.add(entry.businessName);

    if (!text(entry.phone) || phoneProblem(entry.phone) !== null) {
      problems.push(`invalid phone: ${entry.businessName}`);
    }

    const address = addressProblem(entry.address);

    if (address !== null) {
      problems.push(`invalid address: ${entry.businessName} (${address})`);
    }
  }

  return problems;
}

export function tradesProblems(trades = TRADES_CATALOG) {
  const problems = [];
  const businessIds = new Set();
  const accountIds = new Set();
  const names = new Set();
  const serviceIds = new Set();
  const workIds = new Set();

  for (const entry of trades) {
    if (businessIds.has(entry.businessId))
      problems.push(`duplicate business id: ${entry.businessId}`);
    if (accountIds.has(entry.accountId)) problems.push(`duplicate account id: ${entry.accountId}`);
    if (names.has(entry.name)) problems.push(`duplicate business name: ${entry.name}`);

    businessIds.add(entry.businessId);
    accountIds.add(entry.accountId);
    names.add(entry.name);

    if (!TRADE_SUBCATEGORIES.has(entry.subcategory)) {
      problems.push(`invalid subcategory: ${entry.name} (${entry.subcategory})`);
    }

    if (!text(entry.phone) || phoneProblem(entry.phone) !== null) {
      problems.push(`invalid phone: ${entry.name}`);
    }

    const address = addressProblem(entry.address);

    if (address !== null) {
      problems.push(`invalid address: ${entry.name} (${address})`);
    }

    if (
      !Number.isInteger(entry.hours.openMinute) ||
      !Number.isInteger(entry.hours.closeMinute) ||
      entry.hours.openMinute < 0 ||
      entry.hours.closeMinute > 1440 ||
      entry.hours.closeMinute <= entry.hours.openMinute
    ) {
      problems.push(`invalid hours: ${entry.name}`);
    }

    if (entry.services.length < 2) {
      problems.push(`not enough services: ${entry.name}`);
    }

    for (const service of entry.services) {
      if (serviceIds.has(service.id)) problems.push(`duplicate service id: ${service.id}`);
      serviceIds.add(service.id);

      if (!text(service.name) || !text(service.description)) {
        problems.push(`service needs name and description: ${service.id}`);
      }

      if (
        service.basePrice !== null &&
        (!Number.isInteger(service.basePrice) || service.basePrice <= 0)
      ) {
        problems.push(`invalid service price: ${service.id}`);
      }

      if (service.basePrice === null && !/cotizar/i.test(service.description)) {
        problems.push(`quote-required service must say cotizar: ${service.id}`);
      }

      if (workIds.has(service.workEntry.id)) {
        problems.push(`duplicate work entry id: ${service.workEntry.id}`);
      }

      workIds.add(service.workEntry.id);

      if (!text(service.workEntry.title) || !text(service.workEntry.description)) {
        problems.push(`work entry needs title and description: ${service.workEntry.id}`);
      }
    }
  }

  return problems;
}

export function imageProblems(images = imageEntries()) {
  const problems = [];
  const ids = new Set();
  const paths = new Set();

  for (const image of [...images.products, ...images.work, ...images.flyers]) {
    const key = `${image.kind}:${image.id}`;

    if (ids.has(key)) problems.push(`duplicate image id: ${key}`);

    ids.add(key);

    if (paths.has(image.assetPath)) problems.push(`duplicate asset path: ${image.assetPath}`);

    paths.add(image.assetPath);

    if (!image.assetPath.startsWith(".dev/staging-seed-assets/")) {
      problems.push(`asset path must live under .dev/staging-seed-assets: ${image.assetPath}`);
    }
  }

  const productPhotoCounts = new Map(
    SEED_CATALOG.flatMap((entry) => entry.products).map((product) => [product.id, 0]),
  );

  for (const image of images.products) {
    const productId = image.productId ?? image.id;

    productPhotoCounts.set(productId, (productPhotoCounts.get(productId) ?? 0) + 1);
  }

  for (const [productId, count] of productPhotoCounts) {
    if (count !== DETAIL_PHOTO_VARIANTS) {
      problems.push(`every product needs ${DETAIL_PHOTO_VARIANTS} photos: ${productId}`);
    }
  }

  const workPhotoCounts = new Map(
    [
      ...TRADES_CATALOG.flatMap((entry) => entry.services.map((service) => service.workEntry.id)),
      ...LAUNDRY_WORK_ENTRIES.map((entry) => entry.id),
    ].map((workEntryId) => [workEntryId, 0]),
  );

  for (const image of images.work) {
    const workEntryId = image.workEntryId ?? image.id;

    workPhotoCounts.set(workEntryId, (workPhotoCounts.get(workEntryId) ?? 0) + 1);
  }

  for (const [workEntryId, count] of workPhotoCounts) {
    if (count !== DETAIL_PHOTO_VARIANTS) {
      problems.push(
        `every service work entry needs ${DETAIL_PHOTO_VARIANTS} photos: ${workEntryId}`,
      );
    }
  }

  if (images.flyers.length !== TRADES_CATALOG.length) {
    problems.push("every new trades business needs one flyer");
  }

  for (const flyer of images.flyers) {
    if (flyer.heroAssetPath === null) {
      problems.push(`flyer needs a hero image: ${flyer.id}`);
    }
  }

  return problems;
}
