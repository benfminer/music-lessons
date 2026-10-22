import { Segmented, Toggle } from '../components/ui/controls'
import { useStore } from '../state/store'
import type { Clef } from '../theory/staff'
import { ChordTool } from '../tools/ChordTool'
import { IntervalTool } from '../tools/IntervalTool'
import { MelodyTool } from '../tools/MelodyTool'
import { RhythmTool } from '../tools/RhythmTool'
import { ScaleTool } from '../tools/ScaleTool'

const TOOLS = [
  { id: 'melody', label: 'Melody', hint: 'Write a tune on the staff or play it in, then hear it back.', el: <MelodyTool /> },
  { id: 'scales', label: 'Scales', hint: 'Pick a starting note and a scale. Watch the steps add up.', el: <ScaleTool /> },
  { id: 'intervals', label: 'Intervals', hint: 'Choose two notes and hear the distance between them.', el: <IntervalTool /> },
  { id: 'chords', label: 'Chords', hint: 'Stack notes into chords. The app names whatever you build.', el: <ChordTool /> },
  { id: 'rhythm', label: 'Rhythm', hint: 'Metronome, rhythm builder and tap-along timing.', el: <RhythmTool /> },
]

export function PlaygroundPage() {
  const pg = useStore((s) => s.playground)
  const setPg = useStore((s) => s.setPlayground)
  const tool = TOOLS.find((t) => t.id === pg.tool) ?? TOOLS[0]

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">Playground</h1>
          <p className="mt-1 text-soft">{tool.hint} Nothing here is graded.</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {tool.id !== 'rhythm' && tool.id !== 'chords' && (
            <Segmented<Clef> label="Clef" size="sm" value={pg.clef} onChange={(clef) => setPg({ clef })}
              options={[{ value: 'treble', label: '𝄞 Treble' }, { value: 'bass', label: '𝄢 Bass' }]} />
          )}
          <Toggle checked={pg.showNames} onChange={(showNames) => setPg({ showNames })} label="Note names" />
        </div>
      </header>
      <nav role="tablist" aria-label="Playground tools" className="flex gap-1 overflow-x-auto border-b border-line">
        {TOOLS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={t.id === tool.id} onClick={() => setPg({ tool: t.id })}
            className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              t.id === tool.id ? 'border-accent text-text' : 'border-transparent text-soft hover:text-text'
            }`}>
            {t.label}
          </button>
        ))}
      </nav>
      <div key={tool.id} className="animate-fade-up">{tool.el}</div>
    </div>
  )
}
