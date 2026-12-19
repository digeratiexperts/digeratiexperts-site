import { useState } from "react";
import { CalendarCheck, FileClock, FolderOpen, Mail, PhoneCall, Printer, KeyRound, Headset, UsersRound, Network } from "lucide-react";

type Props = { slug: string; plan: readonly string[] };

export function LocalWork({slug, plan}:Props) {
  const [checked,setChecked] = useState<string[]>([]);
  const [step,setStep] = useState(0);
  const [opened,setOpened] = useState(false);
  const tasks = plan.slice(1);
  switch (slug) {
    case "chandler-az":
      return <div className="desk-sheet">
        <div><CalendarCheck aria-hidden /><span>Example · Monday onboarding</span></div>
        <h2>{plan[0]}</h2>
        {tasks.map(task=><label key={task}>
          <input type="checkbox" checked={checked.includes(task)} onChange={e=>setChecked(e.target.checked ? [...checked,task] : checked.filter(item=>item!==task))} />
          <span>{task}</span></label>)}
        <div><progress aria-label="First-day preparation" value={checked.length} max={tasks.length} /><strong aria-live="polite">{checked.length} of {tasks.length} ready</strong></div>
      </div>;
    case "phoenix-az":
      return <div className="desk-branches">
        <div><h2>{plan[0]}</h2>
        <p>Select a team to see its role in a sample phone outage.</p></div>
        <div role="group" aria-label="Who handles the request?">
          {[UsersRound,Network,Headset].map((Icon,i)=><button key={i} aria-pressed={step===i} onClick={()=>setStep(i)}>
            <Icon aria-hidden /><span>{["Local office","Internal IT","Digerati"][i]}</span>
          </button>)}
        </div>
        <strong aria-live="polite">{tasks[step]}</strong>
      </div>;
    case "mesa-az":
      return <div className="desk-restore">
        <div><FolderOpen aria-hidden/><strong>Project files</strong><span>Example</span></div>
        <h2>Which copy would you restore?</h2>
        <div role="group" aria-label="Example file versions">{["Today, 11:20 AM","Today, 8:30 AM","Yesterday, 4:15 PM"].map((label,i)=>
          <button key={label} aria-pressed={i===step} onClick={()=>setStep(i)}><FileClock size={20} aria-hidden/>{label}<span>{["After damage","Before damage","Older copy"][i]}</span></button>)}</div>
        <p aria-live="polite">{["This copy contains the damaged files. Check an earlier version.","Start here. Restore a separate copy and have the owner check it.","Check what changed overnight before choosing this version."][step]}</p>
      </div>;
    case "gilbert-az":
      return <div className="desk-move">
        <svg viewBox="0 0 470 155" fill="none" aria-label="Example floor plan with a reception desk, shared workspace and two exam rooms" role="img">
          <g stroke="currentColor" strokeWidth="2">
            <path d="M10 144V10H460V144H110M72 144H10M182 10V72M182 110V144M320 10V77H286M252 77h-70M320 77V10M320 77h48M402 77h58" />
            <path d="M72 144v-38Q110 106 110 144M182 110h38Q220 72 182 72M252 77V43Q286 43 286 77M402 77V43Q368 43 368 77" strokeWidth="1" opacity=".5"/>
            <path d="M38 37h66v22H60v18H38ZM128 19h31v28h-31ZM129 104h31v21h-31ZM208 22h66v17h-66ZM358 22h66v17h-66ZM290 102h60v23h-60Z" fill="#fff9f4" />
          </g>
          <path d="M90 150V91H270V56H298M90 91V65" stroke="#a5004d" strokeDasharray="5 4" strokeWidth="2" />
          <g fill="#a5004d"><circle cx="90" cy="65" r="5"/><circle cx="298" cy="61" r="5"/><circle cx="270" cy="91" r="5"/></g>
        </svg>
        <h2>{plan[0]}</h2>
        {[CalendarCheck,Printer,FolderOpen].map((Icon,i)=>
          <details key={i} open={i===0}><summary><Icon size={21} aria-hidden />{["Appointments","Front desk","Shared folders"][i]}</summary><p>{tasks[i]}</p></details>)}
      </div>;
    case "tempe-az":
      return <div className="desk-handoff">
        <div><KeyRound aria-hidden/>Example · Contractor access</div>
        <h2>{plan[0]}</h2>
        <ol>{tasks.map((task,i)=><li key={task}><strong>{["Before the final day","At handoff","When the work ends"][i]}</strong><p>{task}</p></li>)}</ol>
      </div>;
    case "scottsdale-az":
      return <div className="desk-mail">
        <div><Mail aria-hidden size={19}/> Example email</div>
        <h2>Updated bank details</h2>
        <blockquote>“Can you use the new account for today’s payment? We need to close by four.”</blockquote>
        <button aria-expanded={opened} onClick={()=>setOpened(!opened)}><PhoneCall size={19} aria-hidden/>{opened?"Hide verification step":"How do I verify this?"}</button>
        {opened && <p>Call the supplier using the number already on file. Confirm the change with the person authorized to approve it.</p>}
      </div>;
    default: return null;
  }
}
