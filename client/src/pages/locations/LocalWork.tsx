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
        <div><CalendarCheck aria-hidden /><span>Monday onboarding</span></div>
        <h2>{plan[0]}</h2>
        {tasks.map(task=><label key={task}>
          <input type="checkbox" checked={checked.includes(task)} onChange={e=>setChecked(e.target.checked ? [...checked,task] : checked.filter(item=>item!==task))} />
          <span>{task}</span></label>)}
        <div><progress aria-label="First-day preparation" value={checked.length} max={tasks.length} /><strong aria-live="polite">{checked.length} of {tasks.length} ready</strong></div>
      </div>;
    case "phoenix-az":
      return <div className="desk-branches">
        <h2>{plan[0]}</h2>
        <p>Follow a request between two offices.</p>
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
        <p>New office · Test plan</p><h2>{plan[0]}</h2>
        {[CalendarCheck,Printer,FolderOpen].map((Icon,i)=>
          <details key={i} open={i===0}><summary><Icon size={21} aria-hidden />{["Appointments","Front desk","Shared folders"][i]}</summary><p>{tasks[i]}</p></details>)}
      </div>;
    case "tempe-az":
      return <div className="desk-handoff">
        <div><KeyRound aria-hidden/>Contractor access</div>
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
