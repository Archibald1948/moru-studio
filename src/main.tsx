import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import { createRoot } from 'react-dom/client'
import { App } from './ui/App'
import './ui/style.css'
import './ui/shoot/shoot.css'
import './ui/prompter/prompter.css'

createRoot(document.getElementById('root')!).render(<App />)
