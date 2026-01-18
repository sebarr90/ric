"use client";

import { useState, useMemo } from 'react';
import Fuse from 'fuse.js';
import ricsData from '../data/ric6.json'; // Tu nuevo JSON jerárquico

// --- 1. Interfaces exactas para tu nuevo JSON ---

interface RicSubItem {
  numero: string;
  contenido: string;
  // Nota: Hereda página del padre si no la tiene, o la agregamos si tu json la tuviera
  pagina?: number | number[]; 
}

interface RicSubPunto {
  numero: string;
  pagina: number | number[];
  contenido: string | null;
  lista?: string[];
  sub_items?: RicSubItem[];
}

interface RicSeccion {
  numero: string;
  titulo: string;
  pagina: number | number[];
  contenido: string | null;
  sub_puntos?: RicSubPunto[];
}

interface RicRoot {
  ric_id: string;
  titulo: string;
  fecha_vigencia: string;
  secciones: RicSeccion[];
}

// --- 2. Interfaz para el objeto "Aplanado" que usará el buscador ---
// Esta es la ficha individual que Fuse encontrará
interface SearchItem {
  id: string;
  ric_id: string;
  ric_titulo: string;
  seccion_titulo: string; // Ej: "Exigencias generales"
  numero: string;         // Ej: "5.6.1"
  pagina: string;         // Ej: "3" o "1-2"
  contenido: string;      // El texto donde buscaremos
  tipo: 'texto' | 'lista'; // Para saber cómo renderizarlo
  lista_items?: string[]; // Si es tipo lista, guardamos el array original
}

export default function BuscadorNormativa() {
  const [query, setQuery] = useState('');

// --- 3. Procesamiento de Datos (Aplanado) ---
  const itemsBuscables = useMemo(() => {
    const flatItems: SearchItem[] = [];
    
    // Aseguramos que data sea un Array de RicRoot
    const ricsArray: RicRoot[] = Array.isArray(ricsData) 
        ? (ricsData as unknown as RicRoot[]) 
        : [(ricsData as unknown as RicRoot)];

    ricsArray.forEach((ric) => {
      // 1. Error corregido: Agregamos el tipo ': RicSeccion'
      ric.secciones.forEach((seccion: RicSeccion) => { // <--- CORRECCIÓN AQUÍ
        
        // 3.1 Agregamos el contenido propio de la sección
        if (seccion.contenido) {
          flatItems.push({
            id: `${ric.ric_id}-${seccion.numero}`,
            ric_id: ric.ric_id,
            ric_titulo: ric.titulo,
            seccion_titulo: seccion.titulo,
            numero: seccion.numero,
            pagina: formatPage(seccion.pagina),
            contenido: seccion.contenido,
            tipo: 'texto'
          });
        }

        // 3.2 Iteramos los sub_puntos
        // 2. Error corregido: Agregamos el tipo ': RicSubPunto'
        seccion.sub_puntos?.forEach((sub: RicSubPunto) => { // <--- CORRECCIÓN AQUÍ
          
          if (sub.contenido) {
            flatItems.push({
              id: `${ric.ric_id}-${sub.numero}`,
              ric_id: ric.ric_id,
              ric_titulo: ric.titulo,
              seccion_titulo: seccion.titulo,
              numero: sub.numero,
              pagina: formatPage(sub.pagina),
              contenido: sub.contenido,
              tipo: sub.lista ? 'lista' : 'texto',
              lista_items: sub.lista
            });
          }

          // 3. Error corregido: Agregamos el tipo ': RicSubItem'
          sub.sub_items?.forEach((nested: RicSubItem) => { // <--- CORRECCIÓN AQUÍ
            flatItems.push({
              id: `${ric.ric_id}-${nested.numero}`,
              ric_id: ric.ric_id,
              ric_titulo: ric.titulo,
              seccion_titulo: seccion.titulo,
              numero: nested.numero,
              pagina: formatPage(sub.pagina), // Hereda página del padre
              contenido: nested.contenido,
              tipo: 'texto'
            });
          });
        });
      });
    });

    return flatItems;
  }, []);

  // --- 4. Configuración de Fuse ---
  const fuse = useMemo(() => new Fuse<SearchItem>(itemsBuscables, {
    keys: [
      'contenido', 
      'numero', 
      'seccion_titulo',
      'lista_items' // Buscamos también dentro del texto de las listas
    ],
    threshold: 0.3, // 0.0 es exacto, 0.4 es más tolerante
    ignoreLocation: true,
    minMatchCharLength: 3
  }), [itemsBuscables]);

  const resultados = useMemo(() => {
    if (!query) return [];
    return fuse.search(query).slice(0, 20);
  }, [query, fuse]);

  // Helper para formatear páginas (puede ser numero o array)
  function formatPage(p: number | number[] | undefined): string {
    if (!p) return "?";
    if (Array.isArray(p)) return p.join("-");
    return p.toString();
  }

  return (
    <div className="max-w-4xl mx-auto p-4 font-sans text-slate-800">
      <div className="mb-8 text-center">
        <h2 className="text-3xl font-extrabold text-blue-900">Consultor Técnico RIC</h2>
        <p className="text-slate-500 mt-2">Busca por artículo, definición o concepto técnico</p>
      </div>
      
      {/* Input */}
      <div className="relative mb-8 shadow-lg rounded-xl bg-white">
        <input 
          type="text" 
          placeholder="Ej: 5.6 puesta a tierra materiales..."
          className="w-full p-5 pl-12 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-100 text-lg transition-all"
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="absolute left-4 top-5 text-slate-400">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </span>
      </div>
      
      {/* Resultados */}
      <div className="space-y-6">
        {resultados.length === 0 && query !== '' && (
            <div className="text-center p-12 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                <p className="text-slate-500">No se encontraron coincidencias exactas.</p>
            </div>
        )}

        {resultados.map(({ item }) => (
          <div key={item.id} className="bg-white border border-slate-200 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden">
            
            {/* Cabecera: Muestra el contexto (RIC > Sección) */}
            <div className="bg-slate-50 px-5 py-3 border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 overflow-hidden">
                    <span className="bg-blue-700 text-white text-xs font-bold px-2 py-1 rounded shadow-sm whitespace-nowrap">
                        {item.ric_id}
                    </span>
                    <span className="text-xs text-slate-500 uppercase font-semibold tracking-wide truncate">
                        {item.seccion_titulo}
                    </span>
                </div>
                <span className="text-[10px] font-mono font-bold text-slate-400 bg-white px-2 py-1 rounded border border-slate-200 whitespace-nowrap">
                    Pág. {item.pagina}
                </span>
            </div>

            {/* Cuerpo: Muestra el Punto Específico y su Contenido */}
            <div className="p-5">
                <div className="flex items-start gap-3">
                    <span className="text-lg font-bold text-blue-800 bg-blue-50 px-2 rounded min-w-fit">
                        {item.numero}
                    </span>
                    <div className="w-full">
                        {/* Contenido Principal */}
                        <p className="text-slate-700 text-sm leading-relaxed mb-2">
                            {item.contenido}
                        </p>

                        {/* Si es una lista (Ej: 5.3 a,b,c...), la renderizamos bonita */}
                        {item.tipo === 'lista' && item.lista_items && (
                           <ul className="mt-3 space-y-2 pl-2">
                               {item.lista_items.map((li, idx) => (
                                   <li key={idx} className="text-sm text-slate-600 flex gap-2 p-2 rounded hover:bg-slate-50 border-l-2 border-transparent hover:border-blue-300 transition-colors">
                                       <span className="text-blue-400">•</span>
                                       {li}
                                   </li>
                               ))}
                           </ul>
                        )}
                    </div>
                </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}