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
        description: "Sopa, guisado, arroz y tortillas",
        price: 8500,
      },
      {
        id: "seed-comida-casera-riquisima-enchiladas-verdes",
        name: "Enchiladas verdes",
        description: "Tortillas rellenas de pollo con salsa verde",
        price: 7500,
      },
      {
        id: "seed-comida-casera-riquisima-pollo-en-mole",
        name: "Pollo en mole",
        description: "Pollo bañado en mole poblano",
        price: 9500,
      },
      {
        id: "seed-comida-casera-riquisima-agua-fresca",
        name: "Agua fresca del día",
        description: "Vaso de 12 oz",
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
        description: "Res salteada con papas y arroz",
        price: 12000,
      },
      {
        id: "seed-comida-peru-arroz-con-pollo",
        name: "Arroz con pollo",
        description: "Arroz verde con pollo y ensalada",
        price: 10000,
      },
      {
        id: "seed-comida-peru-causa-limena",
        name: "Causa limeña",
        description: "Papa amarilla rellena de pollo",
        price: 8000,
      },
      {
        id: "seed-comida-peru-chicha-morada",
        name: "Chicha morada",
        description: "Vaso de 12 oz",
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
        description: "Con crema, queso y cebolla",
        price: 8500,
      },
      {
        id: "seed-desayunos-estacion-huevos-rancheros",
        name: "Huevos rancheros",
        description: "Con salsa roja y frijoles",
        price: 9000,
      },
      {
        id: "seed-desayunos-estacion-cafe-de-olla",
        name: "Café de olla",
        description: "Con canela y piloncillo",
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
        description: "Con salsa verde, crema y queso gratinado",
        price: 9000,
      },
      {
        id: "seed-sazon-ale-tacos-dorados",
        name: "Tacos dorados",
        description: "Con lechuga, crema y salsa",
        price: 8000,
      },
      {
        id: "seed-sazon-ale-agua-fresca",
        name: "Agua fresca",
        description: "Sabor del día",
        price: 3000,
      },
      {
        id: "seed-sazon-ale-hamburguesa",
        name: "Hamburguesa de res",
        description: "Con carne de res, queso, lechuga, jitomate y papas a la francesa",
        price: 12500,
      },
      {
        id: "seed-sazon-ale-flan",
        name: "Flan napolitano",
        description: "Porción individual con caramelo",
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
        description: "Pan con frijoles, queso y pico de gallo",
        price: 6500,
      },
      {
        id: "seed-sazon-ale-desayunos-hot-cakes",
        name: "Hot cakes",
        description: "Con miel y mantequilla",
        price: 7000,
      },
      {
        id: "seed-sazon-ale-desayunos-licuado",
        name: "Licuado de plátano",
        description: "Con leche y avena",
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
        description: "Con pollo, verduras y aderezo",
        price: 9500,
      },
      {
        id: "seed-hojarasca-sandwich-pollo",
        name: "Sándwich de pollo",
        description: "Con pan artesanal y papas",
        price: 8500,
      },
      {
        id: "seed-hojarasca-jugo-verde",
        name: "Jugo verde",
        description: "Con nopal, piña y apio",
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
        description: "Con aguacate, queso y verduras",
        price: 7500,
      },
      {
        id: "seed-loncheria-sofia-sincronizada",
        name: "Sincronizada",
        description: "Tortilla con jamón y queso",
        price: 6000,
      },
      {
        id: "seed-loncheria-sofia-refresco",
        name: "Refresco",
        description: "Lata de 355 ml",
        price: 2500,
      },
      {
        id: "seed-loncheria-sofia-hamburguesa",
        name: "Hamburguesa clásica",
        description: "Con carne de res, queso, lechuga, jitomate y papas a la francesa",
        price: 9500,
      },
      {
        id: "seed-loncheria-sofia-flan",
        name: "Flan napolitano",
        description: "Porción individual con caramelo",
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
        description: "Con carne, queso y papas",
        price: 11000,
      },
      {
        id: "seed-monchis-papas",
        name: "Papas a la francesa",
        description: "Porción individual",
        price: 4500,
      },
      {
        id: "seed-monchis-malteada",
        name: "Malteada",
        description: "Sabor chocolate o vainilla",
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
        description: "Con tortillas y salsa",
        price: 22000,
      },
      {
        id: "seed-pollos-gordo-medio-pollo",
        name: "Medio pollo asado",
        description: "Con tortillas y salsa",
        price: 12000,
      },
      {
        id: "seed-pollos-gordo-arroz",
        name: "Complemento de arroz",
        description: "Porción individual",
        price: 3000,
      },
      {
        id: "seed-pollos-gordo-refresco",
        name: "Refresco",
        description: "Lata de 355 ml",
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
        description: "Pastel húmedo de chocolate",
        price: 25000,
      },
      {
        id: "seed-reposteria-dulce-concha-vainilla",
        name: "Concha de vainilla",
        description: "Concha esponjosa con costra de vainilla",
        price: 2500,
      },
      {
        id: "seed-reposteria-dulce-galletas-nuez",
        name: "Galletas de nuez",
        description: "Paquete de seis piezas",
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
        description: "Con piña, cebolla y cilantro",
        price: 2500,
      },
      {
        id: "seed-tacos-profe-suadero",
        name: "Taco de suadero",
        description: "Con cebolla y cilantro",
        price: 2800,
      },
      {
        id: "seed-tacos-profe-quesadillas",
        name: "Orden de quesadillas",
        description: "Tres piezas con queso",
        price: 7000,
      },
      {
        id: "seed-tacos-profe-horchata",
        name: "Agua de horchata",
        description: "Vaso de 12 oz",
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
        description: "Con queso y salsa verde",
        price: 2500,
      },
      {
        id: "seed-tamales-alicia-mole",
        name: "Tamal de mole",
        description: "Con pollo y mole",
        price: 2800,
      },
      {
        id: "seed-tamales-alicia-atole",
        name: "Atole de vainilla",
        description: "Vaso de 12 oz",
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
        description: "Ropa lavada y doblada",
        basePrice: 3500,
      },
      {
        id: "seed-lavanderia-leon-edredon",
        name: "Lavado de edredón",
        description: "Edredón matrimonial",
        basePrice: 12000,
      },
      {
        id: "seed-lavanderia-leon-planchado",
        name: "Planchado por pieza",
        description: "Camisa o blusa",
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
        description: "Instalación de contactos, apagadores y revisión de cableado en interiores.",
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
          "Diagnóstico y reparación de fallas eléctricas. Precio a cotizar según diagnóstico y material.",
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
          "Instalación o reemplazo de tablero. Precio a cotizar según capacidad y material.",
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
        description: "Detección y reparación de fugas en tubería y conexiones.",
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
        description: "Destape de drenaje con equipo manual o eléctrico.",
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
        description: "Instalación de calentador de agua. Precio a cotizar según equipo y material.",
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
          "Fabricación e instalación de puerta de madera. Precio a cotizar según medidas y material.",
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
          "Repisa de madera a medida con soporte oculto. Precio a cotizar según medidas y material.",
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
          "Reparación de muebles de madera. Precio a cotizar según diagnóstico y material.",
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
        description: "Pintura de muros y plafón de un cuarto de hasta 20 m², incluye material.",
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
        description: "Resane y pintura de fachada. Precio a cotizar según superficie y material.",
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
          "Pintura de rejas y herrería con esmalte. Precio a cotizar según piezas y material.",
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
          "Fabricación e instalación de portón de hierro. Precio a cotizar según medidas y material.",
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
          "Fabricación e instalación de protecciones metálicas. Precio a cotizar según medidas y material.",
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
          "Reparación de reja o estructura metálica. Precio a cotizar según diagnóstico y material.",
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
          "Instalación de minisplit. Precio a cotizar según equipo, instalación y material.",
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
        description: "Limpieza y mantenimiento preventivo de aire acondicionado.",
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
        description: "Carga de gas refrigerante. Precio a cotizar según equipo y cantidad.",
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
  return `.dev/seed-assets/products/${productId}.jpg`;
}

export function workAssetPath(workEntryId) {
  return `.dev/seed-assets/work/${workEntryId}.jpg`;
}

export function flyerAssetPath(businessId) {
  return `.dev/seed-assets/flyers/${businessId}.jpg`;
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

    if (!image.assetPath.startsWith(".dev/seed-assets/")) {
      problems.push(`asset path must live under .dev/seed-assets: ${image.assetPath}`);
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
