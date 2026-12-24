import type { Engine } from '../../stage/engine'
import { PrompterEditor } from '../prompter/PrompterEditor'
import { ShotEditor } from '../shoot/ShotEditor'
import { TakeList } from '../shoot/TakeList'

export function ShootEditor({ engine }: { engine: Engine | null }) {
  return (
    <>
      <header className="panel-head"><h2>촬영</h2></header>
      <ShotEditor engine={engine} />
      <PrompterEditor />
      <TakeList />
    </>
  )
}
