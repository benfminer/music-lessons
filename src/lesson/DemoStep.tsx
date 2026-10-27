import type { ReactNode } from 'react'
import { Button } from '../components/ui/controls'
import { NextHint } from '../components/ui/NextHint'
import { useNextKey } from '../components/ui/useNextKey'
import { ArrowIcon } from '../components/ui/icons'
import type { DemoId, Step } from '../content/types'
import { ChordTool } from '../tools/ChordTool'
import { IntervalTool } from '../tools/IntervalTool'
import { ScaleTool } from '../tools/ScaleTool'
import { BeatDemo } from './demos/BeatDemo'
import { ChordTonesDemo } from './demos/ChordTonesDemo'
import { CircleDemo } from './demos/CircleDemo'
import { KeyChordsDemo } from './demos/KeyChordsDemo'
import { KeyScaleDemo } from './demos/KeyScaleDemo'
import { KeySignatureDemo } from './demos/KeySignatureDemo'
import { MajorMinorDemo } from './demos/MajorMinorDemo'
import { NoteValuesDemo } from './demos/NoteValuesDemo'
import { ProgressionDemo } from './demos/ProgressionDemo'
import { QuestionAnswerDemo } from './demos/QuestionAnswerDemo'
import { StaffMapDemo } from './demos/StaffMapDemo'
import { StepsDemo } from './demos/StepsDemo'

const DEMOS: Record<DemoId, () => ReactNode> = {
  beat: () => <BeatDemo />,
  noteValues: () => <NoteValuesDemo />,
  steps: () => <StepsDemo />,
  scaleTool: () => <ScaleTool />,
  intervalTool: () => <IntervalTool />,
  chordTool: () => <ChordTool />,
  trebleMap: () => <StaffMapDemo clef="treble" />,
  bassMap: () => <StaffMapDemo clef="bass" />,
  majorMinor: () => <MajorMinorDemo />,
  keyScale: () => <KeyScaleDemo />,
  keySignature: () => <KeySignatureDemo />,
  circleSharps: () => <CircleDemo focus="sharps" />,
  circleFlats: () => <CircleDemo focus="flats" />,
  keyChords: () => <KeyChordsDemo />,
  progression: () => <ProgressionDemo />,
  chordTones: () => <ChordTonesDemo />,
  questionAnswer: () => <QuestionAnswerDemo />,
}

export interface DemoStepProps {
  step: Extract<Step, { kind: 'demo' }>
  onDone: () => void
}

export function DemoStep({ step, onDone }: DemoStepProps) {
  useNextKey(onDone)
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <p className="max-w-2xl text-soft">{step.text}</p>
        {step.tries && (
          <ul className="shrink-0 rounded-2xl border border-line bg-panel p-3 text-sm md:max-w-sm">
            <li className="mb-1 text-xs font-semibold uppercase tracking-wider text-accent-ink">Try this</li>
            {step.tries.map((t) => (
              <li key={t} className="flex gap-2 py-0.5 text-soft"><span className="text-accent-ink">›</span>{t}</li>
            ))}
          </ul>
        )}
      </div>
      {DEMOS[step.demo]()}
      <div className="flex justify-end gap-3">
        <NextHint />
        <Button variant="primary" onClick={onDone}>Continue <ArrowIcon /></Button>
      </div>
    </div>
  )
}
