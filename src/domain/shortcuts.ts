export interface Shortcut {
  keys: string[]
  label: string
}

export interface ShortcutGroup {
  title: string
  shortcuts: Shortcut[]
}

export function shortcutGroups(mod: string): ShortcutGroup[] {
  return [
    {
      title: 'General',
      shortcuts: [
        { keys: [mod, 'K'], label: 'Paleta de comandos' },
        { keys: [mod, 'J'], label: 'Agente Eve' },
        { keys: ['r'], label: 'Sincronizar' },
        { keys: ['?'], label: 'Atajos de teclado' },
      ],
    },
    {
      title: 'Listas',
      shortcuts: [
        { keys: ['j', 'k'], label: 'Bajar / subir por la lista' },
        { keys: ['Espacio'], label: 'Inspección rápida (Quick Peek)' },
        { keys: ['o'], label: 'Abrir en GitHub (también Enter)' },
        { keys: ['/'], label: 'Filtrar la página (Esc limpia)' },
        { keys: ['f'], label: 'Cambiar alcance de repositorios (Resumen)' },
      ],
    },
    {
      title: 'Ir a',
      shortcuts: [
        { keys: ['g', 'o'], label: 'Resumen' },
        { keys: ['g', 'p'], label: 'Pull requests' },
        { keys: ['g', 'a'], label: 'Actions' },
        { keys: ['g', 'i'], label: 'Issues' },
        { keys: ['g', 'h'], label: 'Salud' },
        { keys: ['g', 'd'], label: 'Actividad' },
        { keys: ['g', 's'], label: 'Ajustes' },
      ],
    },
  ]
}
