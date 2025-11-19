type ViewFn = () => string;

class Router {
  private routes: Record<string, ViewFn> = {};
  private appEl: HTMLElement | null = null;

  constructor() {
    window.addEventListener("DOMContentLoaded", () => {
      this.appEl = document.getElementById("app");
      this.render(location.pathname || "/");
    });
    window.onpopstate = () => this.render(location.pathname);
    document.addEventListener("click", this.globalClickHandler.bind(this));
  }

  add(path: string, view: ViewFn) {
    this.routes[path] = view;
  }

  navigate(path: string) {
    if (location.pathname !== path) {
      history.pushState({}, "", path);
      this.render(path);
    } else {
      this.render(path);
    }
  }

  private render(path: string) {
    const html = this.routes[path]?.() ?? this.notFound();
    if (this.appEl) {
      this.appEl.innerHTML = html;
    }
    this.attachViewEvents();
  }

  private notFound(): string {
    return `
      <div class="fondo">
        ${cabecera("Página no encontrada")}
        <div class="cuerpo">
          <h1>404</h1>
          <p>La vista solicitada no existe.</p>
          <button class="btn" data-route="/">Volver al inicio</button>
        </div>
      </div>
    `;
  }

  // Delegación de eventos global para navegación y toggles
  private globalClickHandler(e: MouseEvent) {
    const target = e.target as HTMLElement;
    if (!target) return;

    // Navegación por data-route (no abrir pestaña nueva)
    const routeEl = target.closest("[data-route]") as HTMLElement | null;
    if (routeEl && routeEl.dataset.route) {
      e.preventDefault();
      this.navigate(routeEl.dataset.route);
      return;
    }

    // Toggle del menú
    if (target.closest(".menu-btn")) {
      e.preventDefault();
      document.querySelector(".menu")?.classList.toggle("active");
      return;
    }

    // Cerrar infoOpcion
    if (target.closest("[data-close-info]")) {
      e.preventDefault();
      const info = target.closest(".infoOpcion");
      info?.classList.remove("active");
      return;
    }

    // Thumbnails galería
    const thumb = target.closest("[data-gallery-thumb]") as HTMLElement | null;
    if (thumb) {
      const galleryId = thumb.dataset.galleryId!;
      const indexStr = thumb.dataset.index!;
      Gallery.setIndex(galleryId, parseInt(indexStr, 10));
      Gallery.render(galleryId);
      return;
    }

    // Flechas galería
    const prev = target.closest("[data-gallery-prev]") as HTMLElement | null;
    if (prev) {
      const galleryId = prev.dataset.galleryId!;
      Gallery.prev(galleryId);
      Gallery.render(galleryId);
      return;
    }
    const next = target.closest("[data-gallery-next]") as HTMLElement | null;
    if (next) {
      const galleryId = next.dataset.galleryId!;
      Gallery.next(galleryId);
      Gallery.render(galleryId);
      return;
    }
  }

  // Eventos por-vista (por ejemplo, despliegue de opcion/infoOpcion)
  private attachViewEvents() {
    // Toggle de opcion al click en el bloque, el círculo o el nombre
    document.querySelectorAll<HTMLElement>(".opcion").forEach((opcion) => {
      opcion.onclick = (e: MouseEvent) => {
        const target = e.target as HTMLElement;
        // evitar que el botón "Cerrar" dentro dispare el toggle
        if (target.closest("[data-close-info]")) return;
        const info = opcion.querySelector<HTMLElement>(".infoOpcion");
        info?.classList.toggle("active");
      };
    });

    // BloqueEnlace: click en imagen o texto navega
    document.querySelectorAll<HTMLElement>(".bloqueEnlace").forEach((bloque) => {
      const route = bloque.dataset.route;
      if (!route) return;
      bloque.onclick = () => this.navigate(route);
    });
  }
}

/* ---------- Cabecera común ---------- */
function cabecera(nombreVista: string): string {
  return `
    <div class="cabecera">
      <div class="cabecera-left">
        <img class="logo" src="public/logo.png" alt="Logo">
        <span class="vista-nombre">${nombreVista}</span>
      </div>
      <button class="menu-btn" aria-label="Abrir menú">▮</button>
      <div class="menu">
        ${menuLink("Inicio", "/")}
        ${menuLink("Quienes Somos", "/quienes")}
        ${menuLink("Inscríbete", "/inscribete")}
        ${menuLink("Proyectos", "/proyectos")}
        ${menuLink("Mercado", "/mercado")}
        ${menuLink("Buscar", "/buscar")}
        ${menuLink("Donar", "/donar")}
      </div>
    </div>
  `;
}

function menuLink(text: string, route: string): string {
  return `<a href="${route}" data-route="${route}">${text}</a>`;
}

/* ---------- Componentes reutilizables ---------- */
function bloqueEnlace(label: string, imgName: string, route: string): string {
  return `
    <div class="bloqueEnlace" data-route="${route}">
      <div class="bloqueEnlace-imgWrap">
        <img src="public/fotos/BloqueEnlace/${imgName}" alt="${label}">
      </div>
      <p class="bloqueEnlace-text">${label}</p>
    </div>
  `;
}

function opcion(nombre: string, colorBg: string, contenidoHTML: string, extraClasses = ""): string {
  return `
    <div class="opcion ${extraClasses}">
      <div class="circle" style="background:${colorBg}"></div>
      <span class="nombreOpcion">${nombre}</span>
      <div class="infoOpcion">
        ${contenidoHTML}
        <div class="infoOpcion-actions">
          <button class="btn-secundario" data-close-info="true">Cerrar</button>
        </div>
      </div>
    </div>
  `;
}

/* ---------- Galería ---------- */
type GalleryData = { id: string; title?: string; images: string[]; current: number };

class Gallery {
  private static galleries: Record<string, GalleryData> = {};

  static register(id: string, images: string[], title?: string) {
    Gallery.galleries[id] = { id, title, images, current: 0 };
  }

  static setIndex(id: string, idx: number) {
    const g = Gallery.galleries[id];
    if (!g) return;
    g.current = (idx + g.images.length) % g.images.length;
  }

  static prev(id: string) {
    const g = Gallery.galleries[id];
    if (!g) return;
    Gallery.setIndex(id, g.current - 1);
  }

  static next(id: string) {
    const g = Gallery.galleries[id];
    if (!g) return;
    Gallery.setIndex(id, g.current + 1);
  }

  static render(id: string) {
    const g = Gallery.galleries[id];
    if (!g) return;
    const currentImg = g.images[g.current];

    const mainEl = document.querySelector<HTMLElement>(`[data-gallery-main="${id}"]`);
    const titleEl = document.querySelector<HTMLElement>(`[data-gallery-title="${id}"]`);
    if (titleEl && g.title) titleEl.textContent = g.title;
    if (mainEl) {
      mainEl.innerHTML = `
        <button class="gal-prev" data-gallery-prev="true" data-gallery-id="${id}" aria-label="Anterior">←</button>
        <img class="gal-main-img" src="${currentImg}" alt="imagen actual">
        <button class="gal-next" data-gallery-next="true" data-gallery-id="${id}" aria-label="Siguiente">→</button>
      `;
    }

    const thumbsEl = document.querySelector<HTMLElement>(`[data-gallery-thumbs="${id}"]`);
    if (thumbsEl) {
      thumbsEl.innerHTML = g.images
        .map((img, i) => `
          <div class="gal-thumb ${i === g.current ? "active" : ""}"
               data-gallery-thumb="true"
               data-gallery-id="${id}"
               data-index="${i}">
            <img src="${img}" alt="miniatura ${i + 1}">
          </div>
        `)
        .join("");
    }
  }

  static widget(id: string, title: string, images: string[]): string {
    // Registrar y construir el contenedor de la galería
    Gallery.register(id, images, title);
    // El render inicial ocurrirá tras render() de la vista
    return `
      <div class="galeria">
        <div class="galeria-header">
          <h4 class="galeria-title" data-gallery-title="${id}">${title}</h4>
        </div>
        <div class="galeria-main" data-gallery-main="${id}"></div>
        <div class="galeria-thumbs" data-gallery-thumbs="${id}"></div>
      </div>
    `;
  }
}

/* ---------- Datos de contenido ---------- */

// Comunidad Digital
const comunidadLinks = [
  { label: "Inscríbete", img: "inscribete.jpg", route: "/inscribete" },
  { label: "Proyectos", img: "proyectos.jpg", route: "/proyectos" },
  { label: "Mercado", img: "mercado.jpg", route: "/mercado" },
  { label: "Buscar", img: "buscar.jpg", route: "/buscar" },
  { label: "Quienes Somos", img: "quienes.jpg", route: "/quienes" },
  { label: "Donaciones", img: "donar.jpg", route: "/donar" }
];

// Mercado
const mercadoLinks = [
  { label: "Pintura", img: "pintura.jpg" },
  { label: "Música", img: "musica.jpg" },
  { label: "Cine", img: "cine.jpg" },
  { label: "Fotografía", img: "fotografia.jpg" },
  { label: "Escultura", img: "escultura.jpg" },
  { label: "Arquitectura", img: "arquitectura.jpg" }
];

// Quienes Somos (info resumida, puedes expandir según tu texto)
const quienesData = [
  {
    nombre: "Cristal Jacob - Presidente",
    foto: "cristal.jpg",
    info: [
      "Artista visual 15 años de experiencia",
      "Exposiciones en Francia, España, Brasil y Chile",
      "Licenciada en artes PUCV",
      "Diplomada en comercialización de las artes visuales UCSC."
    ]
  },
  {
    nombre: "Lodein Ingrid Beltrán - Secretaria",
    foto: "ingrid.jpg",
    info: [
      "Ingeniería civil industrial Mención gestión de la universidad Biobío",
      "Diplomada en comercialización de las artes visuales UCSC",
      "Gestora cultural fortalecimiento de territorio (+ de 10 años)",
      "Titiretera."

    ]
  },
  { 
    nombre: "Roberto Orellana - Tesorero",
    foto: "roberto.jpg",
    info: [
      "Ingeniería civil electricista (U de Chile)",
      "22 años de experiencia profesional (18 proyectos de ingeniería y construcción para la industria minera)",
      "Gerente de proyecto; gerente de ingeniería, gerente funcional, líder de disciplina eléctrica e ingeniero eléctrico en diseño y estudios."

    ]
  },
  {
    nombre: "Susan Parra - Recursos Humanos",
    foto: "susan.jpg",
    info: [
      "Relacionadora pública.",
      "Coach ontológico certificada",
      "Profesora de yoga para niños",
      "20 años de experiencia profesional en empresas nacionales y multinacionales en minería.",
      "Directora de empresas, gerente de finanzas y RR.HH. Experiencia en comunicaciones gubernamentales y desarrollo de comunicación con comunidades en minería."

    ]
  },
  {
    nombre: "Javier Irigoien - Masterización Digital",
    foto: "javier.jpg",
    info: [
      "Periodista (1995 - Universidad Diego Portales),",
      "Diplomado en Marketing (1996 - Pontificia Universidad Católica de Chile),",
      "Bachiller en Arte (2005 - Pontificia Universidad Católica de Valparaíso) y",
      "Magíster Internacional en Comunicación Estratégica (2016 - Universidad Diego Portales).",
      "Posee más de 20 años de experiencia en Comunicaciones, Marketing-Comunicaciones y Gestión del Cambio en empresas orientadas tanto a mercados institucionales, como de consumo masivo.",
      "Desarrolla sus funciones de manera transversal a las fases de gestión estratégica, planificación, ejecución y monitoreo, ya sea liderando equipos de trabajo o interactuando de manera autónoma con agentes externos. Incorpora metodologías de trabajo de alcance corporativo tanto para la generación de oportunidades de negocio, como para alinear culturalmente a los públicos internos.",
      "Alcanza un manejo avanzado de herramientas de software para automatizar procesos de comunicación y para el desarrollo de proyectos y procesos “in-house”.",
      "Además, posee experiencia a nivel de docencia y capacitación de equipos de trabajo."
    ]
  },
  {
    nombre: "Carlos Henrrikson - Redactor",
    foto: "carlos.jpg",
    info: [
      "Nació en Santiago el 31 de mayo de 1974.",
      "Escritor, traductor y ensayista.",
      "Ha publicado:",
        "* En tiempos como estos (cuentos; Valparaíso: Gobierno Regional de Valparaíso, 2002),",
        "* An Old Blues Songbook (poemas; Santiago: Ed. del Temple, 2006),",
        "* Despoblados (poemas; Santiago, Ed, Fuga, 2010),",
        "* Esplendor (cuentos; Valparaíso: Narrativa Punto Aparte, 2011),",
        "* 44 canciones realistas (poemas; Santiago: Pez Espiral, 2015),",
        "* Lumbre y portazos. Ejercicios de estilo (plaquette de poemas; Valparaíso: Inubicalistas, 2018),",
        "* Siete pagos (cuentos; Valparaíso: Narrativa Punto Aparte, 2019),",
        "* La Conquista. Sección I del Libro de La Fundación (poemas; Lyon: Grand Trou, 2020);",
      "Y como traductor:",
        "* Historias del tiempo pasado, de Charles Perrault (Santiago: Das Kapital, 2013),",
        "* Siete poemas, de Marina Tzvetáyeva (Santiago: Das Kapital, 2016),",
        "* A la producción (traducción de textos de constructivismo ruso, Viña del Mar: Ed. Catálogo, 2018) y",
        "* Acerca de esto, de Vladímir Mayakovsky (Viña del Mar: Ed. Mundana, 2020).",
      "Tras residir en Valparaíso durante varios años, vive en Lyon (Francia).",
      "En la actualidad, administra su proyecto editorial personal Ediciones Grand Trou, de carácter digital",
        "* https://grandtrou.blogspot.com/"

    ]
  },
  {
    nombre: "Marcos Llerena - Consultor",
    foto: "marcos.jpg",
    info: [
      "Nacido en Arica – Chile el 7 de octubre de 1962.",
      "Licenciado en Teoría e Historia del Arte.",
      "Licenciado en Ciencias del Desarrollo.",
      "Diplomado en Cooperación Cultural Iberoamericana.",
      "Estudios de Magíster en Ciencias Políticas (en curso).",
      "Instituto de Asuntos Públicos – Escuela de Postgrado Universidad de Chile.",
      "Especialista en diseño y evaluación de políticas y programas culturales en el ámbito de las políticas públicas del estado y del ámbito privado, con experticia en educación artística y en artes escénicas.",
      "Conferencista en Educación Artística en el ámbito formal y no formal.",
      "Docente universitario en temas de gestión, producción, marketing cultural y políticas culturales públicas.",
      "Es Vicepresidente de la Corporación Fidel Sepúlveda Llanos y Director en la Fundación Amaru y Director de Relaciones Públicas y Relaciones Públicas en la ONG ORO Negro de Arica y Parinacota.",
      "En la actualidad colabora con la Agrupación Sociocultural Haití Chile de Migrantes Haitianos en la Provincia de San Antonio, gestionando iniciativas en el ámbito de sus Derechos Laborales, Humanos y Culturales."

    ]
  },
  {
    nombre: "Luz Ramirez - Consultora",
    foto: "luz.jpg",
    info: [
      "Profesora General Básica, Licenciada en Educación",
      "“Soy una profesional del área de la educación, con experiencia en coordinación de equipos de trabajo e implementación de políticas públicas con énfasis territorial y gestión cultural. Tengo como desafío profesional aportar al desarrollo integral de las comunidades, centrando mi trabajo en sus miembros más vulnerables, con el objetivo de colaborar en la disminución de la brecha social existente en Chile”"
    ]
  }
];

// Proyectos: rutas de ejemplo (ajusta a tus fotos reales)
const galResidencia = [
  "public/fotos/proyectos/residencia/ciro.jpg",
  "public/fotos/proyectos/residencia/cristal.jpg",
  "public/fotos/proyectos/residencia/dafna.jpg",
  "public/fotos/proyectos/residencia/espacio.jpg",
  "public/fotos/proyectos/residencia/kenji.jpg"
];
const galMonje = [
  "public/fotos/proyectos/monje/monje_1.jpg",
  "public/fotos/proyectos/monje/monje_2.jpg",
  "public/fotos/proyectos/monje/monje_3.jpg"
];
const galExpo = [
  "public/fotos/proyectos/exposiciones/expo_1.jpg",
  "public/fotos/proyectos/exposiciones/expo_2.jpg",
  "public/fotos/proyectos/exposiciones/expo_3.jpg"
];

/* ---------- Vistas ---------- */

// 1. Comunidad Digital
function viewComunidad(): string {
  return `
    <div class="fondo">
      ${cabecera("Comunidad Digital")}
      <div class="cuerpo grid-3">
        ${comunidadLinks.map(l => bloqueEnlace(l.label, l.img, l.route)).join("")}
      </div>
    </div>
  `;
}

// 2. Mercado
function viewMercado(): string {
  return `
    <div class="fondo">
      ${cabecera("Mercado")}
      <div class="cuerpo grid-3">
        ${mercadoLinks.map(l => bloqueEnlace(l.label, l.img, "/mercado")).join("")}
      </div>
    </div>
  `;
}

// 3. Inscríbete
function viewInscribete(): string {
  const amanteArte = opcion(
    "Amante del Arte",
    "yellow",
    `
      <div class="form-group">
        <label>Correo electrónico</label>
        <input type="email" placeholder="correoDe@ejemplo.com">
      </div>
      <div class="form-group">
        <label>Georeferenciación</label>
        <div class="map-placeholder">[Mapa aquí]</div>
        <small>Le enviaremos información de lo que suceda en su entorno.</small>
      </div>
    `
  );

  const espacioCultural = opcion(
    "Espacio Cultural",
    "blue",
    `
      <p>Registra tus eventos en nuestro calendario</p>
      <div class="form-group">
        <input type="date">
      </div>
      <button class="btn">Enviar</button>
    `
  );

  const artista = opcion(
    "Artista",
    "magenta",
    `
      <p>Sube tu obra acá</p>
      <div class="tags">
        <span>Poesía</span><span>Pintura</span><span>Acrílico</span><span>Escultura</span>
        <span>Óleo</span><span>Abstracto</span><span>Música</span><span>Acuarela</span>
        <span>Realista</span><span>Artesanía</span><span>Pigmentos</span><span>Hiperrealista</span>
        <span>Teatro</span><span>Técnica mixta</span><span>Naif</span><span>Cine</span>
        <span>Impresionista</span><span>Social</span>
      </div>
      <input type="file" multiple>
    `
  );

  const invitacion = `
    <div class="invitacion">
      <h3>Te invitamos a participar activamente en este experimento artístico cultural</h3>
      <div class="invitacion-links">
        <button class="btn" data-route="/donar">Hazte socio</button>
        <button class="btn" data-route="/donar">Donaciones para otros proyectos en carpeta</button>
        <button class="btn" data-route="/donar">Donaciones para proyectos específicos (Ley de Donaciones)</button>
      </div>
    </div>
  `;

  return `
    <div class="fondo">
      ${cabecera("Inscríbete")}
      <div class="cuerpo">
        ${amanteArte}
        ${espacioCultural}
        ${artista}
        ${invitacion}
      </div>
    </div>
  `;
}

// 4. Buscar
function viewBuscar(): string {
  const porDisciplina = opcion(
    "Por disciplina",
    "lightgreen",
    `
      <div class="tags">
        <span>Pintura</span><span>Escultura</span><span>Música</span><span>Danza</span>
        <span>Teatro</span><span>Cine</span><span>Artesanía</span><span>Arquitectura</span>
        <span>Cocina</span><span>Grabado</span><span>Fotografía</span>
      </div>
    `
  );
  const porEspecialidad = opcion(
    "Por especialidad",
    "orange",
    `
      <div class="tags">
        <span>Acuarela</span><span>Óleo</span><span>Acrílico</span><span>Pigmentos naturales</span>
        <span>Técnica mixta</span><span>Realista</span><span>Hiperrealista</span><span>Naif</span>
        <span>Impresionista</span><span>Abstracto</span><span>Social</span><span>Otros</span>
      </div>
    `
  );
  const ubicacion = opcion(
    "Ubicación (Georreferenciado)",
    "purple",
    `
      <div class="map-placeholder">[Mapa aquí]</div>
    `
  );
  const porNombre = opcion(
    "Nombre",
    "red",
    `
      <input type="text" placeholder="Nombre del artista">
      <button class="btn">Buscar</button>
    `
  );

  return `
    <div class="fondo">
      ${cabecera("Buscar")}
      <div class="cuerpo">
        ${porDisciplina}
        ${porEspecialidad}
        ${ubicacion}
        ${porNombre}
      </div>
    </div>
  `;
}

// 5. Quienes Somos
function viewQuienes(): string {
  const contenido = quienesData
    .map((q) => {
      const infoList = `<ul>${q.info.map((i) => `<li>${i}</li>`).join("")}</ul>`;
      const infoHTML = `
        <div class="quienes-info">
          <div class="quienes-info-left">${infoList}</div>
          <div class="quienes-info-right">
            <img src="public/fotos/quienes/${q.foto}" alt="${q.nombre}">
          </div>
        </div>
      `;
      return opcion(q.nombre, "dimgray", infoHTML, "quienes-opcion");
    })
    .join("");

  return `
    <div class="fondo">
      ${cabecera("Quienes Somos")}
      <div class="cuerpo quienes-cuerpo">
        ${contenido}
      </div>
    </div>
  `;
}

// 6. Proyectos
function viewProyectos(): string {
  // Widgets de galería
  const wResidencia = Gallery.widget("gal-residencia", "Residencia", galResidencia);
  const wMonje = Gallery.widget("gal-monje", "Monje", galMonje);
  const wExpo = Gallery.widget("gal-expo", "Exposiciones y Eventos", galExpo);

  const opResidencia = opcion("Residencia", "white", `
    <div class="tabs">
      <span class="tab">Ciro</span>
      <span class="tab">Cristal</span>
      <span class="tab">Dafna</span>
      <span class="tab">Espacio</span>
      <span class="tab">Kenji</span>
    </div>
    ${wResidencia}
  `, "proyecto-opcion");

  const opMonje = opcion("Monje", "white", `${wMonje}`, "proyecto-opcion");
  const opExpo = opcion("Exposiciones y Eventos", "white", `${wExpo}`, "proyecto-opcion");

  // Render inicial de galerías tras insertar en DOM
  setTimeout(() => {
    Gallery.render("gal-residencia");
    Gallery.render("gal-monje");
    Gallery.render("gal-expo");
  }, 0);

  return `
    <div class="fondo">
      ${cabecera("Proyectos")}
      <div class="cuerpo proyectos-cuerpo">
        ${opResidencia}
        ${opMonje}
        ${opExpo}
      </div>
    </div>
  `;
}

// Donar (simple)
function viewDonar(): string {
  return `
    <div class="fondo">
      ${cabecera("Donar")}
      <div class="cuerpo">
        <h3>Gracias por tu interés en colaborar</h3>
        <p>Puedes donar a proyectos específicos o apoyar iniciativas generales.</p>
        <button class="btn">Donar</button>
      </div>
    </div>
  `;
}

/* ---------- Registro de rutas ---------- */
const router = new Router();
router.add("/", viewComunidad);
router.add("/mercado", viewMercado);
router.add("/inscribete", viewInscribete);
router.add("/buscar", viewBuscar);
router.add("/quienes", viewQuienes);
router.add("/proyectos", viewProyectos);
router.add("/donar", viewDonar);
