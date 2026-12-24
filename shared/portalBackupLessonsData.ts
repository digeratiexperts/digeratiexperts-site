/**
 * Backup & Business Continuity track for Portal Learning.
 *
 * Client lessons and module overviews from the DE backup and business-continuity
 * curriculum. Only files marked for clients are included; staff-only files are
 * left out. Generated once from the curriculum sources, then edited for client
 * wording: staff notes removed, planned items labeled "Coming soon", and the
 * "How DE handles it today" text limited to what DE does today.
 */

export type BackupLessonStatus = "available" | "coming_soon";

export type BackupListItem = { text: string; lessonId: string | null };
export type BackupStatusItem = { title: string; status: BackupLessonStatus; lessonId: string | null };
export type BackupQuizItem = { q: string; a: string };

export type BackupBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: BackupListItem[] }
  | { type: "ol"; items: BackupListItem[] }
  | { type: "status"; items: BackupStatusItem[] }
  | { type: "quiz"; items: BackupQuizItem[] };

export type BackupSection = { heading: string; blocks: BackupBlock[] };

export type BackupLesson = {
  id: string;
  kind: "lesson" | "overview";
  moduleId: string;
  moduleTitle: string;
  title: string;
  minutes: number;
  status: BackupLessonStatus;
  /** Status label in the source curriculum, for traceability. */
  sourceStatus: string;
  sections: BackupSection[];
};

export const BACKUP_TRACK_MODULES: Array<{ id: string; title: string }> = [
  {
    "id": "m01",
    "title": "Backup Fundamentals"
  },
  {
    "id": "m04",
    "title": "Windows Recovery Tools"
  },
  {
    "id": "m05",
    "title": "Recovery Fundamentals"
  },
  {
    "id": "m06",
    "title": "Business Continuity & Disaster Recovery Concepts"
  },
  {
    "id": "m08",
    "title": "Ransomware Resilience & Immutability"
  },
  {
    "id": "m09",
    "title": "Security & Access"
  },
  {
    "id": "m11",
    "title": "Compliance & Governance"
  }
];

export const BACKUP_TRACK_LESSONS: BackupLesson[] = [
  {
    "id": "bc-m01-overview",
    "kind": "overview",
    "moduleId": "m01",
    "moduleTitle": "Backup Fundamentals",
    "title": "Backup Fundamentals overview",
    "minutes": 5,
    "status": "available",
    "sourceStatus": "overview",
    "sections": [
      {
        "heading": "Cover",
        "blocks": [
          {
            "type": "p",
            "text": "**Backup Fundamentals**"
          },
          {
            "type": "p",
            "text": "After reading this module, you will be able to decide which of your systems, cloud services, and directories must be backed up, how often, and in how many places, and what proof you should ask for before you rely on any of it."
          }
        ]
      },
      {
        "heading": "The business question",
        "blocks": [
          {
            "type": "p",
            "text": "If a file is deleted, a database is damaged, a cloud mailbox is emptied, or the office itself is lost, do we have a clean copy of everything the business depends on, and can we get it back?"
          }
        ]
      },
      {
        "heading": "Five terms to know",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "The 3-2-1 rule — Keep three copies of your data, on two kinds of storage, with one copy offsite.",
                "lessonId": "bc-m01-01"
              },
              {
                "text": "Databases and application-aware backup — Backing up a database in a consistent state so it opens after a restore.",
                "lessonId": "bc-m01-05"
              },
              {
                "text": "SaaS backup (Microsoft 365 and Google Workspace) — A separate copy of cloud email, files, chat, and sites, kept outside the vendor.",
                "lessonId": "bc-m01-06"
              },
              {
                "text": "Hybrid backup (local plus cloud) — A fast local copy for quick restores plus a cloud copy that survives loss of the office.",
                "lessonId": "bc-m01-08"
              },
              {
                "text": "Scheduling — When backups run and how often, which sets how much recent work you can lose.",
                "lessonId": "bc-m01-11"
              }
            ]
          }
        ]
      },
      {
        "heading": "What good looks like",
        "blocks": [
          {
            "type": "p",
            "text": "A well-run backup setup follows the 3-2-1 rule and uses hybrid backup so everyday restores are fast and a disaster copy lives elsewhere. Every laptop, server, and virtual machine is covered, databases are backed up in an application-aware way, and cloud mail, files, and directory settings have their own separate copies. Snapshots and versioning let teams undo bad changes, and schedules are set from how much data each system can afford to lose. Each part is checked with regular restore tests."
          }
        ]
      },
      {
        "heading": "What goes wrong",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "**The database that would not open:** A practice backed up its server by copying folders. After a server failure the files restored, but the practice-management database was inconsistent and refused to start, costing days of work.",
                "lessonId": null
              },
              {
                "text": "**The contracts that expired:** A broker deleted a departed employee's cloud account and its shared folder. When a dispute needed those contracts months later, the vendor's recycle bin copies had expired and no separate cloud backup existed.",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "Ask your provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Which systems, databases, cloud services, and directory settings are backed up today, and which are not?",
                "lessonId": null
              },
              {
                "text": "Do we keep at least three copies, with one offsite and protected from deletion?",
                "lessonId": null
              },
              {
                "text": "Are our databases backed up in an application-aware way, and has a restored database been opened and checked?",
                "lessonId": null
              },
              {
                "text": "How often does each system back up, and does that match how much data we can afford to lose?",
                "lessonId": null
              },
              {
                "text": "Can you show us a recent restore test for a server, a database, and a cloud mailbox?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "Where DE is today",
        "blocks": [
          {
            "type": "status",
            "items": [
              {
                "title": "The 3-2-1 rule",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "File and folder backup",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Endpoints",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Hypervisors",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Databases and application-aware backup",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "SaaS backup (Microsoft 365 and Google Workspace)",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Identity backup (users, groups and access policies)",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Hybrid backup (local plus cloud)",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Snapshots",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Versioning",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Scheduling",
                "status": "available",
                "lessonId": null
              }
            ]
          },
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Your next step",
        "blocks": [
          {
            "type": "p",
            "text": "List every place your business data lives: office servers, laptops, databases, cloud email and files, and your directory. For each one, write down whether a separate backup exists, how often it runs, and when it was last restored in a test. To review your backup coverage with Digerati Experts, call PHONE."
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m01-01",
    "kind": "lesson",
    "moduleId": "m01",
    "moduleTitle": "Backup Fundamentals",
    "title": "The 3-2-1 rule",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "The 3-2-1 rule is the oldest sound rule in backup. It means keeping at least three copies of your data, on two different kinds of storage, with at least one copy stored offsite. Your live working files count as the first copy, and two separate backups make up the rest."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "A single backup copy sitting right next to the original server dies with it in an office fire, a break-in, a flood, or a ransomware attack. When your only backup shares the same building, the same power, or the same network login as your main systems, one bad event can wipe out both at once. Keeping three copies in different places is what turns a potential company-ending disaster into a manageable bad afternoon. It also gives insurers, auditors, and key customers confidence that a single mistake or hardware failure will not halt your business."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "You keep your active business data on your primary systems, a fast local backup on separate storage in your building for quick day-to-day restores, and a third copy in a remote cloud location. Because the local copy and the offsite copy live on different media and in different places, a problem that destroys one does not reach the other."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Summit Crest Dental, a fictional eighteen-person dental practice. Their patient scheduling and imaging data lived on an office server, and they plugged an external hard drive into the back of that same server each night. One weekend, an electrical surge damaged both the server and the connected drive at the same time. After switching to a 3-2-1 setup with a separate local backup device and an offsite cloud copy, a later drive failure only cost them a brief pause while they restored from the local copy, knowing the cloud copy was still safe miles away."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Where do all three copies of our data live right now, and are at least two different storage types used?",
                "lessonId": null
              },
              {
                "text": "Is our offsite copy truly separated from our main office network so a local attacker cannot reach and delete it?",
                "lessonId": null
              },
              {
                "text": "How do we know both the local and offsite copies are completing cleanly every day?",
                "lessonId": null
              },
              {
                "text": "Can you show us a recent backup report or plan summary that lists our local and offsite storage targets?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services and tracks your backup targets and plans. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Hybrid backup (local plus cloud)",
                "lessonId": "bc-m01-08"
              },
              {
                "text": "Immutability",
                "lessonId": "bc-m08-01"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "In the 3-2-1 rule, what do the three numbers stand for?",
                "a": "Three copies of your data, on two different kinds of storage, with one copy stored offsite."
              },
              {
                "q": "If a business backs up its server to a USB drive plugged into that same server and keeps no cloud copy, why does that fail the 3-2-1 rule?",
                "a": "It only has two copies in one location, so a fire, theft, power surge, or ransomware event at the office can destroy both the original data and the backup together."
              },
              {
                "q": "What evidence can you ask a provider for to confirm your 3-2-1 setup is working?",
                "a": "A current backup report or recovery plan summary showing both the local and offsite storage targets and recent completed runs."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m01-02",
    "kind": "lesson",
    "moduleId": "m01",
    "moduleTitle": "Backup Fundamentals",
    "title": "File and folder backup",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "File and folder backup means copying the specific documents, spreadsheets, and directories you choose to a safe location, and then copying only what changed on later runs. Instead of capturing an entire computer operating system every time, it focuses directly on the files your team creates and edits."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "File and folder backup is the first line of defense for accidental deletion, overwritten spreadsheets, and a lost or stolen laptop. It is also the part of backup that everyday staff understand best, because they work inside those folders all day. Without it, a single wrong click before a big client meeting or a broken laptop at an airport can erase weeks of proposals, contracts, or financial records. Keeping those folders protected keeps teams productive and avoids awkward delays with clients."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "During the first run, the backup software copies all the chosen folders to a safe destination. On later scheduled runs, it checks what is new or edited and sends only those changes, which keeps backups fast and light on your internet connection. When someone loses a file, you can pull back that single item without touching the rest of the computer."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Redrock Architecture, a fictional twelve-person design studio. A project manager was cleaning up old folders before a zoning hearing and accidentally deleted the active permit drawings for a commercial client, then emptied the recycle bin. Because their shared project folders were backed up on a regular schedule, their provider restored the missing folder from the previous run in minutes. The studio made the afternoon hearing without having to redraw a single page."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Which specific folders on our computers and shared drives are included in our file and folder backup, and which are left out?",
                "lessonId": null
              },
              {
                "text": "How often do file backups run during the workday, and how quickly can a single deleted file be restored?",
                "lessonId": null
              },
              {
                "text": "If someone saves over a file with bad changes, how far back can we reach older copies?",
                "lessonId": null
              },
              {
                "text": "Can you provide a sample restore log or recent backup report showing that our chosen folders completed without skipped files?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today Backup of your files and folders is delivered through provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Versioning",
                "lessonId": "bc-m01-10"
              },
              {
                "text": "Scheduling",
                "lessonId": "bc-m01-11"
              },
              {
                "text": "Granular recovery",
                "lessonId": "bc-m05-02"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "Why does file and folder backup copy only what changed after the first run?",
                "a": "Copying only new and edited files keeps later backups fast and avoids overwhelming your internet connection or storage."
              },
              {
                "q": "An employee overwrites an important pricing spreadsheet and saves it. How does file and folder backup help?",
                "a": "If earlier versions are kept from prior backup runs, you can restore the spreadsheet as it looked before the bad edit."
              },
              {
                "q": "What should you ask a provider to verify about your file and folder backup?",
                "a": "Ask which folders are actually included or excluded, and ask for a recent backup report confirming those folders completed without skipped files."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m01-03",
    "kind": "lesson",
    "moduleId": "m01",
    "moduleTitle": "Backup Fundamentals",
    "title": "Endpoints",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Endpoints are the laptops, desktops, and servers where your people actually keep and do their work. Every computer an employee logs into—whether it sits on a desk in the office or travels in a backpack—is an endpoint."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "A lot of real business data lives on a laptop and nowhere else. Even when companies use cloud drives or shared office servers, executives, sales staff, and field workers routinely save drafts, exports, and local files directly on their own machines. If endpoints are not included in your backup plan, that data is not in the plan at all. A dropped laptop, a spilled coffee, or a theft from a car can permanently wipe out work that never made it to a central server, costing time, deals, and client trust."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Endpoint backup places lightweight software on each company laptop, desktop, or server so it can send protected copies of its data to safe storage whenever it is online. Because laptops leave the office and sleep between meetings, endpoint backup is built to pause cleanly and catch up automatically when the device reconnects."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Copperline Engineering, a fictional thirty-person civil engineering firm. Their senior estimator kept several active bid spreadsheets on his laptop desktop while traveling between job sites. When his laptop was stolen from a hotel room, the firm worried they would miss a major municipal bid deadline. Because every company laptop was covered as an endpoint in their backup plan, their provider restored the estimator's desktop files onto a spare machine the next morning, and the bid went out on time."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Are all company laptops and desktops backed up, or only our central servers?",
                "lessonId": null
              },
              {
                "text": "What happens when a traveling employee is offline for a few days—does the backup catch up automatically when they reconnect?",
                "lessonId": null
              },
              {
                "text": "How do we make sure new laptops are added to the backup plan on day one instead of being forgotten?",
                "lessonId": null
              },
              {
                "text": "Can you share an inventory report showing every active company device and the date of its last successful backup?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "File and folder backup",
                "lessonId": "bc-m01-02"
              },
              {
                "text": "Hypervisors",
                "lessonId": "bc-m01-04"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "Why is backing up only central servers not enough for most businesses?",
                "a": "Employees routinely save drafts, exports, and active work directly on their laptops and desktops, so that data is left unprotected if endpoints are not included in the backup plan."
              },
              {
                "q": "How does endpoint backup handle laptops that leave the office and go offline?",
                "a": "It pauses cleanly when the laptop disconnects or sleeps and catches up automatically once the device is back online."
              },
              {
                "q": "What report can you ask a provider for to confirm every company computer is covered?",
                "a": "An inventory report listing every active company device and the date of its last successful backup."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m01-04",
    "kind": "lesson",
    "moduleId": "m01",
    "moduleTitle": "Backup Fundamentals",
    "title": "Hypervisors",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "A hypervisor is the software layer that lets one physical server run several separate virtual machines at the same time, such as VMware, Hyper-V, or Proxmox. Each virtual machine acts like its own independent server, running its own operating system and business software."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Virtual servers are often where your core line-of-business systems live—accounting, inventory, scheduling, and file sharing. Backing up a hypervisor host the wrong way can leave you with files that look complete on paper but refuse to start when you actually need them. If a host fails and your virtual machine backups are broken, your whole office can sit idle while technicians try to rebuild systems from scratch. Proper hypervisor backup protects the entire virtual server so it can be brought back reliably as a working unit."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Instead of treating a virtual machine like a plain folder of files, hypervisor-aware backup talks to the host software to pause disk changes briefly and capture a clean image of each virtual machine. That image includes the operating system, applications, and data together, so the virtual server can be restored onto the same host or started on another machine."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Clearbrook Manufacturing, a fictional fifty-person precision parts maker. They ran three virtual machines on one physical server in their back closet: one for accounting, one for shop-floor scheduling, and one for shared drawings. When a power supply failure damaged the main server, their provider used clean virtual machine backups to spin up all three systems on replacement hardware. Because the backups captured each virtual machine properly, the shop floor resumed work without rebuilding every server from zero."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Which hypervisors do we run today, and does your backup tool support them natively?",
                "lessonId": null
              },
              {
                "text": "Are you backing up each virtual machine as a complete, bootable system or only copying individual folders inside it?",
                "lessonId": null
              },
              {
                "text": "If our main physical server dies, can you start our virtual machines on another host right away?",
                "lessonId": null
              },
              {
                "text": "Can you show us a recent restore test proving one of our virtual machines actually booted from backup?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Databases and application-aware backup",
                "lessonId": "bc-m01-05"
              },
              {
                "text": "Instant virtualization",
                "lessonId": "bc-m05-10"
              },
              {
                "text": "Endpoints",
                "lessonId": "bc-m01-03"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What does a hypervisor do for a business?",
                "a": "It lets one physical server run multiple independent virtual machines, each hosting its own operating system and business applications."
              },
              {
                "q": "Why is it risky to back up a virtual server the wrong way?",
                "a": "A backup taken without proper hypervisor support can look complete but fail to boot or restore when the physical server dies."
              },
              {
                "q": "What proof should you ask a provider for regarding your virtual machines?",
                "a": "A recent restore test or verification log showing that a backed-up virtual machine actually booted cleanly."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m01-05",
    "kind": "lesson",
    "moduleId": "m01",
    "moduleTitle": "Backup Fundamentals",
    "title": "Databases and application-aware backup",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Application-aware backup means backing up a database or business application so the copy captures a consistent state, instead of copying files that are in the middle of being written. It applies to systems such as SQL Server, Exchange, accounting databases, and line-of-business applications that keep data changing all day."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "A copy of a live database taken the wrong way can look fine and refuse to open. That is the most expensive kind of surprise, because nobody notices until the day you need it. If your accounting, scheduling, or customer records sit in a database, an inconsistent backup can turn a recoverable server failure into days of lost work and data entry. A consistent backup is what lets the business recover, not just restore files."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "An application-aware backup tells the application that a backup is about to start. The application finishes the writes it has in progress, pauses briefly, and lets the backup copy a clean picture of the data. On Windows, this usually happens through the system's own consistent-snapshot service (Volume Shadow Copy Service) and the application's backup writer. On Linux, the usual approach is a database dump or a snapshot taken with the database's own hooks. The result is a backup the database can open and use."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Sonoran Dental Group, a fictional practice with four offices. Their practice-management database ran on a small server and was backed up every night by copying the server's folders. When the server failed, the files restored without errors, but the database reported corruption and would not start. The practice lost several days while a specialist tried to repair it. An application-aware backup would have captured the database in a consistent state that opened cleanly."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Which of our databases and business applications are backed up in an application-aware way, and which are copied as plain files?",
                "lessonId": null
              },
              {
                "text": "How do you know when a database backup was inconsistent or a backup writer failed?",
                "lessonId": null
              },
              {
                "text": "Has anyone restored one of our databases from backup and confirmed it opened and worked?",
                "lessonId": null
              },
              {
                "text": "How does the backup handle databases on Linux as well as Windows?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Restore verification and boot testing",
                "lessonId": "bc-m05-07"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What makes an application-aware backup different from copying files?",
                "a": "It coordinates with the application so the backup captures a consistent state, rather than copying data that is mid-write."
              },
              {
                "q": "Why is an inconsistent database backup dangerous?",
                "a": "It can look complete but refuse to open when you restore it, and that usually shows up only during an emergency."
              },
              {
                "q": "What proof should you ask for about your databases?",
                "a": "A record of a restore where the database was brought back from backup and confirmed to open and work."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m01-06",
    "kind": "lesson",
    "moduleId": "m01",
    "moduleTitle": "Backup Fundamentals",
    "title": "SaaS backup (Microsoft 365 and Google Workspace)",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "SaaS backup is a separate backup of your cloud email, files, chat, and sites, kept outside the vendor that runs them. For most small businesses that means Microsoft 365 (Exchange, OneDrive, SharePoint, Teams) or Google Workspace (Gmail, Drive, and shared drives)."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Cloud providers keep their service running. They do not promise to give you back a file a staff member deleted or an account an attacker emptied. Vendor recycle bins and retention settings help for a while, but they are not a backup, and they can expire or be changed. A separate copy is what protects the business from mistakes, a departing employee who deletes their mailbox, or an attacker who wipes mail and files from a stolen account."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "A SaaS backup connects to your cloud tenant through an authorized account and copies mailboxes, files, sites, and chats to storage you or your provider control. The first run copies everything. Later runs copy only what changed, and earlier versions are kept according to your retention rules. When something is lost, you restore a single message, folder, mailbox, or site from a chosen date."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Mesa Verde Logistics, a fictional freight broker. A former dispatcher had their Microsoft 365 account deleted when they left, along with a shared folder of carrier contracts. Months later, a customer dispute needed those contracts. The recycle bin copies had long expired, and the company had no separate backup of Microsoft 365. They settled the dispute without the records. A SaaS backup would have kept the mailbox and folder for as long as the retention rule required."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Is our Microsoft 365 or Google Workspace data backed up to storage outside the vendor?",
                "lessonId": null
              },
              {
                "text": "Which parts are covered: mail, OneDrive or Drive, SharePoint or shared drives, and Teams or chat?",
                "lessonId": null
              },
              {
                "text": "How long are cloud backups kept, and can we restore one mailbox, folder, or file from a specific date?",
                "lessonId": null
              },
              {
                "text": "What happens to a user's backup when their account is deleted or their license is removed?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Identity backup (users, groups and access policies)",
                "lessonId": "bc-m01-07"
              },
              {
                "text": "Retention",
                "lessonId": "bc-m11-01"
              },
              {
                "text": "Granular recovery",
                "lessonId": "bc-m05-02"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "Why is a cloud provider's recycle bin not the same as a backup?",
                "a": "It is limited in time, can be changed or emptied, and stays inside the same vendor account, so it does not protect you the way a separate copy does."
              },
              {
                "q": "Name two ways cloud data is commonly lost.",
                "a": "A staff member deleting files or mail, and an attacker emptying an account; deleting a departed employee's account can also remove their data."
              },
              {
                "q": "What should you confirm about coverage?",
                "a": "Which cloud services are backed up (mail, files, sites, chat), where the copy is kept, and how long it is retained."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m01-07",
    "kind": "lesson",
    "moduleId": "m01",
    "moduleTitle": "Backup Fundamentals",
    "title": "Identity backup (users, groups and access policies)",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Identity backup is a saved copy of how your directory is set up: users, groups, roles, and access rules such as conditional access policies. The directory is the system that decides who can sign in and what they can reach."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "After an account takeover, rebuilding who can reach what from memory takes days. A saved copy takes hours. Attackers who take over an administrator account often change groups and access rules to keep their way in or to lock your team out. Accidental changes can do similar damage. Without a record of how access was set up before, recovery becomes guesswork, and guesswork often leaves gaps that weaken security."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "An identity backup regularly exports the directory configuration: the list of users and their attributes, group memberships, roles, and access policies. Each export is stored with a date, so you can compare today's setup with an earlier one. If something is changed or deleted, you can see exactly what changed and restore the affected users, groups, or rules to the earlier state."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Copper State Engineering, a fictional firm with thirty staff. An attacker phished an administrator's password, added themselves to privileged groups, and removed the multi-factor requirement for several accounts. The firm locked the attacker out, but nobody could say which groups and rules had been changed. Rebuilding access took the better part of a week, and one weakened rule was missed. A dated identity backup would have shown every change and allowed a quick restore to the earlier setup."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Is our directory configuration (users, groups, roles, and access policies) backed up, and how often?",
                "lessonId": null
              },
              {
                "text": "Can you show us what changed in our directory between two dates?",
                "lessonId": null
              },
              {
                "text": "Can individual groups or policies be restored without rolling back everything?",
                "lessonId": null
              },
              {
                "text": "Who can access the identity backups, and are they protected from the same accounts that manage the directory?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "SaaS backup (Microsoft 365 and Google Workspace)",
                "lessonId": "bc-m01-06"
              },
              {
                "text": "Role-based access control (RBAC)",
                "lessonId": "bc-m09-06"
              },
              {
                "text": "Multi-factor authentication (MFA)",
                "lessonId": "bc-m09-04"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What does an identity backup save?",
                "a": "The directory setup: users, groups, roles, and access rules such as conditional access policies."
              },
              {
                "q": "Why does it matter after an account takeover?",
                "a": "Attackers often change groups and access rules; a dated copy shows what changed and lets you restore the earlier setup quickly instead of rebuilding from memory."
              },
              {
                "q": "What should you ask about restoring identity settings?",
                "a": "Whether individual users, groups, or policies can be restored, and whether the backups are protected from the accounts that manage the directory."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m01-08",
    "kind": "lesson",
    "moduleId": "m01",
    "moduleTitle": "Backup Fundamentals",
    "title": "Hybrid backup (local plus cloud)",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Hybrid backup means keeping a fast local copy of your backups for quick restores and a second copy in the cloud for safety. It combines on-premises and cloud backup under one plan."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Local restores are fast. Cloud copies survive a building loss. Business owners usually need both. Restoring a large server from the cloud alone can take a long time over an internet connection, while a local-only copy can be lost in the same fire, flood, theft, or ransomware attack that takes down the servers. Hybrid backup gives you speed for everyday restores and distance for disasters."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Backups are written first to local storage, such as a backup appliance or network storage in the office. A copy is then sent to cloud storage, often outside working hours so it does not slow the business down. Everyday restores, like a deleted file or a failed server, come from the local copy. If the office or the local copy is lost, the cloud copy is used to recover. Both copies should follow the same retention rules."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Ironwood Fabrication, a fictional metal shop. Their backups lived only on a network storage box in the same room as their servers. Ransomware encrypted the servers and the storage box together, and the shop had no offsite copy. Later, after rebuilding, they kept a local copy for fast restores and added a cloud copy held separately. When a server drive failed months later, they restored from the local copy within the morning."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Do we have both a local copy and an offsite cloud copy of our backups?",
                "lessonId": null
              },
              {
                "text": "How long does a full server restore take from the local copy, and from the cloud copy?",
                "lessonId": null
              },
              {
                "text": "Is the cloud copy protected so that an attacker who reaches our local systems cannot delete it?",
                "lessonId": null
              },
              {
                "text": "Do both copies follow the same retention rules?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "The 3-2-1 rule",
                "lessonId": "bc-m01-01"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What are the two parts of hybrid backup?",
                "a": "A fast local copy for quick restores and a second copy in the cloud that survives loss of the office."
              },
              {
                "q": "Why is a local-only backup risky?",
                "a": "It can be destroyed or encrypted by the same event that takes down the servers, such as fire, theft, or ransomware."
              },
              {
                "q": "Which copy is normally used for an everyday restore?",
                "a": "The local copy, because it is faster; the cloud copy is there for when the local copy or the office is lost."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m01-09",
    "kind": "lesson",
    "moduleId": "m01",
    "moduleTitle": "Backup Fundamentals",
    "title": "Snapshots",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "A snapshot is a frozen, point-in-time view of data that you can return to later. It records what a disk, volume, virtual machine, or storage system looked like at one moment, without making a full separate copy each time."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Snapshots are how you roll back after a bad change or an attack. How many you keep and where they live decides how far back you can go. A snapshot taken just before a software update or just before an attack can bring a system back in minutes. But snapshots stored on the same system they protect are not a backup on their own: if that system fails or an attacker deletes the snapshots, they are gone with it."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "When a snapshot is taken, the system marks the current state and then keeps track of blocks that change afterward. Returning to the snapshot means putting those changed blocks back. Because only changes are tracked, snapshots are quick to create and take little space at first, but they grow as data changes. A backup can use a snapshot to copy data that is in use without interrupting work. Snapshots are then kept or removed according to a schedule."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Canyon Ridge Medical Billing, a fictional billing office. Before a major update to their billing software, their provider confirmed that a snapshot of the server had just been taken. The update broke the software, and the server was rolled back to the snapshot within the hour. The office lost only a few entries, which staff re-entered. Because the snapshots were also copied into a separate backup, they would still have been available if the server itself had failed."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Are snapshots taken on our servers, storage, or virtual machines, and how often?",
                "lessonId": null
              },
              {
                "text": "How many snapshots are kept, and how far back can we roll back?",
                "lessonId": null
              },
              {
                "text": "Are snapshots copied into a separate backup, or do they live only on the system they protect?",
                "lessonId": null
              },
              {
                "text": "Can an administrator or an attacker delete our snapshots?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE reads snapshot records from provider services and shows them with your recovery plan. DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Versioning",
                "lessonId": "bc-m01-10"
              },
              {
                "text": "Rollback",
                "lessonId": "bc-m05-03"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What is a snapshot?",
                "a": "A frozen, point-in-time view of data that you can return to later."
              },
              {
                "q": "Why are snapshots on the same system not a backup by themselves?",
                "a": "If the system fails or an attacker deletes the snapshots, they are lost along with the data they protect."
              },
              {
                "q": "What should you ask about how far back you can go?",
                "a": "How many snapshots are kept, how often they are taken, and whether they are copied into a separate backup."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m01-10",
    "kind": "lesson",
    "moduleId": "m01",
    "moduleTitle": "Backup Fundamentals",
    "title": "Versioning",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Versioning means keeping earlier versions of a file or stored object so an overwrite or deletion can be undone. Instead of replacing the old copy, the system keeps it and adds the new one beside it."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Ransomware and mistakes both overwrite good files. Versions let you reach the file as it was yesterday. If someone saves bad edits over a contract, or ransomware encrypts a folder, an older version is often the fastest way back. Versioning also protects backups themselves: if an attacker overwrites or deletes backup files in versioned storage, the earlier versions can remain."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "When versioning is turned on, saving over a file creates a new version and keeps the previous one. Deleting a file usually marks it as deleted but keeps the earlier versions. You can then restore a chosen earlier version. Storage systems such as object storage offer versioning for stored objects, and backup systems keep versions of files across runs. Retention rules decide how many versions are kept and for how long, which also affects storage cost."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Saguaro Title Services, a fictional title company. An employee opened a shared pricing workbook, pasted in outdated figures, and saved it. The mistake was noticed two days later, after several more saves. Because the shared storage kept earlier versions, the workbook from before the bad edit was restored in minutes. Without versioning, staff would have had to rebuild the pricing by hand."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Is versioning turned on for our backups and for our cloud storage?",
                "lessonId": null
              },
              {
                "text": "How many earlier versions are kept, and for how long?",
                "lessonId": null
              },
              {
                "text": "Can an administrator or an attacker permanently delete earlier versions?",
                "lessonId": null
              },
              {
                "text": "How do we restore one earlier version of a single file?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE can read whether storage versioning is turned on for your storage. DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Snapshots",
                "lessonId": "bc-m01-09"
              },
              {
                "text": "Object Lock (locking)",
                "lessonId": "bc-m08-03"
              },
              {
                "text": "Retention",
                "lessonId": "bc-m11-01"
              },
              {
                "text": "File History and Previous Versions",
                "lessonId": "bc-m04-04"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What does versioning keep?",
                "a": "Earlier versions of a file or stored object, so an overwrite or deletion can be undone."
              },
              {
                "q": "How does versioning help after ransomware?",
                "a": "Encrypted or overwritten files, including backup files, may still have earlier clean versions that can be restored."
              },
              {
                "q": "What decides how many versions you keep?",
                "a": "Your retention rules, which also affect how much storage is used."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m01-11",
    "kind": "lesson",
    "moduleId": "m01",
    "moduleTitle": "Backup Fundamentals",
    "title": "Scheduling",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Scheduling means deciding when backups run and how often. A schedule can be nightly, several times a day, hourly, or continuous, and it can differ by system."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "How often you back up sets the most data you can lose. A nightly job means up to a day of work at risk. For a business that enters orders, invoices, or patient records all day, losing a day can mean re-doing work, calling customers, or missing deadlines. Schedules also need to fit the business day: a backup that runs during peak hours can slow systems down, and one that runs while laptops are off or away never runs at all."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Each backup job has a schedule that says when it starts and how often it repeats. The schedule should be set from the recovery point objective (RPO), the amount of recent data the business can afford to lose, for each system. Critical systems may need frequent backups, while rarely changed archives can run less often. Monitoring confirms each scheduled run actually completed, and alerts flag missed or failed runs. Bandwidth limits can keep large runs from slowing the office."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Prescott Valley Supply, a fictional wholesale distributor. Their server was backed up once a night. When the server failed late in the afternoon, the most recent good backup was from the night before, and a full day of orders had to be re-entered from paper tickets and emails. Afterward, they set more frequent backups for the order system during business hours, matched to how much work they could afford to redo."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "How often is each of our systems backed up, and does that match how much data we can afford to lose?",
                "lessonId": null
              },
              {
                "text": "How do we find out when a scheduled backup is missed or fails?",
                "lessonId": null
              },
              {
                "text": "Are laptops that are off or away from the office backed up when they reconnect?",
                "lessonId": null
              },
              {
                "text": "Are backups scheduled so they do not slow down the business day?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today Schedules are stored with each client plan, and DE warns when a schedule cannot meet the recovery point target. DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Recovery Point Objective (RPO)",
                "lessonId": "bc-m05-06"
              },
              {
                "text": "File and folder backup",
                "lessonId": "bc-m01-02"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "How does backup frequency relate to data loss?",
                "a": "It sets the most recent work you can lose; a nightly backup means up to a day of work may be at risk."
              },
              {
                "q": "What should a backup schedule be based on?",
                "a": "The recovery point objective for each system, meaning how much recent data the business can afford to lose."
              },
              {
                "q": "What should you ask about missed backups?",
                "a": "How missed or failed scheduled runs are detected and reported to you."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m04-04",
    "kind": "lesson",
    "moduleId": "m04",
    "moduleTitle": "Windows Recovery Tools",
    "title": "File History and Previous Versions",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "File History and Previous Versions are built-in Windows features that keep earlier copies of your files so you can restore an older draft yourself. When enabled, Windows saves snapshots of folders or files over time, allowing you to recover a deleted document or undo an unwanted edit without waiting for technical support."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "They give staff a fast self-service undo, before anyone opens a ticket. People accidentally overwrite a proposal, delete a row in a shared spreadsheet, or save over a contract almost every week. Without a quick way to pull back yesterday's version, that small mistake becomes a support request, a stalled deadline, and lost productivity while a technician tracks down a backup. Self-service file recovery keeps minor mistakes from interrupting the workday."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Windows periodically saves earlier copies of files either to a designated backup location through File History or as local shadow copies that appear under Previous Versions. When a file is changed or removed, you can view the list of saved timestamps and restore the copy you need. Because these copies live close to your everyday workspace, recovery takes moments rather than requiring a full system restore."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider a fictional 22-person marketing agency, Westlake Creative, where an account manager accidentally saves a blank template over a finished client pitch deck an hour before a meeting. Instead of panicking or waiting in a support queue, the account manager checks Previous Versions for that folder, picks the copy from earlier that morning, and restores the finished presentation in minutes. The client meeting starts on time, and no IT ticket is needed."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Are File History or Previous Versions enabled on our workstations and shared folders, or do all file restores require a support ticket?",
                "lessonId": null
              },
              {
                "text": "How far back do local previous versions go before older copies are automatically cleared?",
                "lessonId": null
              },
              {
                "text": "If a laptop's hard drive fails completely or ransomware locks the local disk, where are the separate off-device backups stored?",
                "lessonId": null
              },
              {
                "text": "Can you show us a sample report confirming which folders are covered by regular backups versus local file history?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Granular recovery",
                "lessonId": "bc-m05-02"
              },
              {
                "text": "Versioning",
                "lessonId": "bc-m01-10"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What is the main business benefit of File History and Previous Versions?",
                "a": "They allow staff to recover accidentally overwritten or deleted files quickly on their own, reducing downtime and support tickets."
              },
              {
                "q": "Are local Previous Versions enough to protect a company if a laptop is stolen or a hard drive dies?",
                "a": "No. Local file copies disappear with the device, so businesses still need separate off-device backups."
              },
              {
                "q": "An employee accidentally deletes half of a budget spreadsheet and saves the file. What is the fastest first check before calling support?",
                "a": "Check whether an earlier copy is available in Previous Versions or File History from before the mistake happened."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m05-overview",
    "kind": "overview",
    "moduleId": "m05",
    "moduleTitle": "Recovery Fundamentals",
    "title": "Recovery Fundamentals overview",
    "minutes": 5,
    "status": "available",
    "sourceStatus": "overview",
    "sections": [
      {
        "heading": "Cover",
        "blocks": [
          {
            "type": "p",
            "text": "**Recovery Fundamentals**"
          },
          {
            "type": "p",
            "text": "After reading this module, you will be able to decide what recovery time and data-loss targets each system needs, which restore tiers your business requires—from a single file to instant virtualization—and what proof you should demand before an emergency happens."
          }
        ]
      },
      {
        "heading": "The business question",
        "blocks": [
          {
            "type": "p",
            "text": "If a key file disappears, an update breaks your main software, or a server dies today, how much recent work could you lose—and how long before your team is actually logged back in and working?"
          }
        ]
      },
      {
        "heading": "Five terms to know",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Recovery Time Objective (RTO) — How long the business can be down before real damage occurs.",
                "lessonId": "bc-m05-05"
              },
              {
                "text": "Recovery Point Objective (RPO) — How much recent data you can afford to lose, measured in time.",
                "lessonId": "bc-m05-06"
              },
              {
                "text": "Granular recovery — Restoring a single file, folder, or mailbox without restoring everything.",
                "lessonId": "bc-m05-02"
              },
              {
                "text": "Restore verification and boot testing — Proving a backup restores and boots to a working login screen.",
                "lessonId": "bc-m05-07"
              },
              {
                "text": "Instant virtualization — Starting a backed-up machine as a virtual machine in minutes while permanent repairs happen.",
                "lessonId": "bc-m05-10"
              }
            ]
          }
        ]
      },
      {
        "heading": "What good looks like",
        "blocks": [
          {
            "type": "p",
            "text": "A well-run recovery setup starts with clear RTO and RPO targets for every critical system, backed by schedules that actually meet them. Small mistakes get fixed in minutes with granular recovery, while hardware failures use bare-metal recovery or instant virtualization. Regular boot testing produces dated screenshots and logs, and sandbox restores let teams test changes safely without touching production."
          }
        ]
      },
      {
        "heading": "What goes wrong",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "**The unbootable backup:** Harborview Property Management backed up only shared folders, not the operating system. When their server drive failed, they had their files but could not start their property management software for days.",
                "lessonId": null
              },
              {
                "text": "**The forgotten morning's work:** Pinecrest Accounting relied on a single nightly backup. When a server crashed late in the afternoon, twelve desks lost almost a full workday of billable tax entries.",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "Ask your provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Have we set clear RTO and RPO targets for each critical system, and do our backup schedules meet them?",
                "lessonId": null
              },
              {
                "text": "Which restore tiers are included: single files, rollback, bare-metal hardware restores, and instant virtualization?",
                "lessonId": null
              },
              {
                "text": "Can you show us dated boot verification screenshots proving our restored systems actually reach a login screen?",
                "lessonId": null
              },
              {
                "text": "Can we restore onto different replacement hardware or a cloud host if our current server model is unavailable?",
                "lessonId": null
              },
              {
                "text": "Can you test a backup or software patch in an isolated sandbox without touching our live network?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "Where DE is today",
        "blocks": [
          {
            "type": "status",
            "items": [
              {
                "title": "Recovery and tiered restore options",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Granular recovery",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Rollback",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Bare-metal recovery",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Recovery Time Objective (RTO)",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Recovery Point Objective (RPO)",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Restore verification and boot testing",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Bootability",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Portability",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Instant virtualization",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Sandbox restores",
                "status": "available",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "Your next step",
        "blocks": [
          {
            "type": "p",
            "text": "Write down your acceptable downtime (RTO) and acceptable data loss (RPO) for your top three business systems, then ask your provider for the most recent boot verification report. To review your recovery targets with Digerati Experts, call PHONE."
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m05-01",
    "kind": "lesson",
    "moduleId": "m05",
    "moduleTitle": "Recovery Fundamentals",
    "title": "Recovery and tiered restore options",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Recovery and tiered restore options describe the range of ways your business can get data and systems back after something goes wrong. Depending on the problem, you might need a single deleted file, a whole disk, a virtual machine, or a complete bare machine rebuilt from scratch. Having tiered options means matching the size of the restore to the size of the failure."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Different failures need different restores. A deleted spreadsheet should not force your team to wait through a full server rebuild, and a dead physical server cannot be fixed by restoring one folder. When your backup plan only offers one heavy-handed restore path, small mistakes turn into expensive downtime. Tiered options keep minor incidents brief and reserve full-scale recovery for true emergencies, protecting both productivity and payroll."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "A tiered recovery setup keeps your backups organized so technicians can pull back either small pieces or entire systems from the same protected copies. When a user loses a file, the system retrieves just that item, while a failed server triggers a broader image or virtual machine restore. This approach lets the response fit the disruption without unnecessary waiting."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Cedar Valley Logistics, a fictional forty-person freight brokerage. On Tuesday morning, an operations coordinator accidentally deletes a folder of carrier contracts. Because their provider supports tiered restores, the team gets the folder back in minutes without interrupting anyone else. Two months later, a storage controller fails in their main office server. This time, the provider uses a full-system restore tier to bring the entire server back on replacement hardware. Both incidents end cleanly because the recovery method matched the problem."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Which restore tiers are included in our plan: single files, mailboxes, whole disks, virtual machines, and bare hardware?",
                "lessonId": null
              },
              {
                "text": "How quickly can we get a single deleted file back compared to a full server?",
                "lessonId": null
              },
              {
                "text": "Do you keep a written log of every recovery run and require a second person to sign off on major restores?",
                "lessonId": null
              },
              {
                "text": "Can you show us a recent restore log or test report demonstrating that multiple restore tiers actually work?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers tiered restore options through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Granular recovery",
                "lessonId": "bc-m05-02"
              },
              {
                "text": "Bare-metal recovery",
                "lessonId": "bc-m05-04"
              },
              {
                "text": "Instant virtualization",
                "lessonId": "bc-m05-10"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "Why should a business have tiered restore options instead of a single full-system restore method?",
                "a": "Because different failures need different restores; a deleted file should not require a full rebuild, and a dead server needs more than a file copy."
              },
              {
                "q": "If an employee deletes one important contract folder by mistake, which kind of restore tier makes the most sense?",
                "a": "A small, targeted restore for that folder rather than restoring an entire disk or server."
              },
              {
                "q": "What evidence can you ask a provider for to confirm they track recoveries properly?",
                "a": "A recovery log showing what was restored, when it happened, and second-person sign-off on major runs."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m05-02",
    "kind": "lesson",
    "moduleId": "m05",
    "moduleTitle": "Recovery Fundamentals",
    "title": "Granular recovery",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Granular recovery means restoring a single file, folder, mailbox, or individual item without restoring an entire machine or database. Instead of rolling back a whole server to rescue one document, you pull back only the exact piece that was lost or damaged."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Granular recovery turns a day-long restore into a ten-minute fix. Most everyday data loss is small: an overwritten proposal, a deleted accounting folder, or a vanished email thread. Without granular recovery, fixing a small mistake means either overwriting everyone else's newer work or spending hours restoring a full image to a temporary space just to copy one file out. Fast, targeted restores keep staff working and prevent small errors from disrupting the whole company."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Backup systems that support granular recovery keep a searchable catalog, or index, of the files and items inside each backup. When something goes missing, a technician searches that catalog, picks the exact item and time point, and restores it without touching the rest of the system."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Imagine Northwind Legal, a fictional eighteen-person law firm. On a busy Thursday afternoon, a paralegal accidentally deletes a client's discovery folder while cleaning up shared drives. Nobody else's work is affected, and the firm cannot afford to roll the whole file server back to the night before because other attorneys have saved hours of new briefs. With granular recovery, the provider locates the exact folder from the morning backup and restores only those files while the rest of the firm keeps working without interruption."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Can you restore individual files, folders, emails, and calendar items without restoring the whole server or mailbox?",
                "lessonId": null
              },
              {
                "text": "How far back can we search for a single deleted file, and how do you handle files whose names we only partly remember?",
                "lessonId": null
              },
              {
                "text": "When you restore a single item, can you place it in a separate folder so it does not overwrite newer versions?",
                "lessonId": null
              },
              {
                "text": "Can you show us a sample restore report or test record from a granular file or mailbox recovery?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers granular recovery for clients through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Recovery and tiered restore options",
                "lessonId": "bc-m05-01"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What is the main advantage of granular recovery over a full-system restore?",
                "a": "It lets you restore a single file, folder, mailbox, or item quickly without overwriting newer work or taking the whole system offline."
              },
              {
                "q": "A manager accidentally overwrites a quarterly budget spreadsheet, while ten other people have been saving new files all morning. Why is granular recovery the right choice?",
                "a": "It restores only the budget spreadsheet from before the mistake, leaving everyone else's morning work untouched."
              },
              {
                "q": "What should you ask a provider about where a restored file goes?",
                "a": "Ask whether they can restore it to a separate folder so it does not overwrite a newer file by accident."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m05-03",
    "kind": "lesson",
    "moduleId": "m05",
    "moduleTitle": "Recovery Fundamentals",
    "title": "Rollback",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Rollback means returning a machine or dataset to an earlier chosen point in time. Instead of rebuilding a system from zero or hunting for individual files, rollback puts the whole environment back to how it looked right before a problem started."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "After a bad software update, a broken configuration change, or a cyberattack, rollback is often the fastest way back to normal operations. Every hour spent troubleshooting a broken update is an hour your team cannot serve customers or bill for their time. Having a clean rollback option gives leadership a predictable exit ramp when a change goes wrong, while also reminding everyone to weigh the newer data that will be set aside when turning the clock back."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "A backup or snapshot system records the state of a machine or dataset at regular points in time. When you trigger a rollback, the system discards the unwanted changes made after your chosen point and restores the earlier clean state, ideally with a plan to undo the rollback itself if needed."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Picture Summit Ridge Dental, a fictional multi-chair dental practice. Over the weekend, an automated software update to their scheduling server introduces a bug that prevents check-in screens from loading on Monday morning. Rather than spending the morning troubleshooting with the software vendor while patients wait in the lobby, the practice approves a rollback to Friday evening's clean restore point. Within a short time, the scheduling system is back to its Friday state and front-desk staff can check patients in while the vendor investigates the bad update offline."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Which of our systems can be rolled back as a whole unit, and how far back do those restore points go?",
                "lessonId": null
              },
              {
                "text": "How do you verify that a chosen rollback point is clean before putting it back into production?",
                "lessonId": null
              },
              {
                "text": "What happens to work created between the rollback point and the outage—can it be saved or exported first?",
                "lessonId": null
              },
              {
                "text": "Do you prepare an undo plan before running a rollback in case the chosen point causes an unexpected issue?",
                "lessonId": null
              },
              {
                "text": "Can you share an example log or test record showing a timed rollback?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE relies on established provider services when clients need rollback. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Snapshots",
                "lessonId": "bc-m01-09"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "When is rollback usually the best recovery option?",
                "a": "Right after a bad update, broken change, or attack when you need to return a whole machine or dataset to a known good point quickly."
              },
              {
                "q": "What trade-off should a founder consider before approving a rollback?",
                "a": "Any new work saved after the chosen rollback point will be set aside unless it is backed up or exported first."
              },
              {
                "q": "Why should a provider have an undo plan before performing a rollback?",
                "a": "In case the chosen earlier point has an unexpected problem and the team needs to reverse the rollback safely."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m05-04",
    "kind": "lesson",
    "moduleId": "m05",
    "moduleTitle": "Recovery Fundamentals",
    "title": "Bare-metal recovery",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Bare-metal recovery means restoring an entire system—operating system, applications, settings, and data—onto a machine that has nothing on it. You start with blank hardware (\"bare metal\") and end with a complete, working computer or server without reinstalling everything by hand."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "When physical hardware dies, is stolen, or is destroyed by fire or water, bare-metal recovery is what turns a blank replacement machine into a working business system. Rebuilding a critical server or specialized workstation from scratch can take days of hunting for software installers, license keys, and custom settings. Bare-metal recovery cuts out that manual rebuild so your team can get back to work as soon as replacement hardware arrives."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Instead of copying only user files, an image-based backup captures the entire disk layout, operating system, and installed programs. During bare-metal recovery, a technician boots the blank replacement machine using recovery media and writes that complete image onto the new drive."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Copper Creek Engineering, a fictional civil engineering firm with twenty-five employees. A power surge destroys the main workstation used for specialized computer-aided design work, which holds custom plugins and local project templates. Buying a replacement PC takes a day, but reinstalling every engineering tool and preference by hand would take most of a week. Because the firm had full-system image backups, their provider performs a bare-metal recovery onto the new workstation. The engineer logs in and sees their familiar desktop, licensed tools, and project templates ready to go."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Are our physical servers and key workstations backed up as full system images capable of bare-metal recovery, or only as files and folders?",
                "lessonId": null
              },
              {
                "text": "Can you restore a bare-metal image onto different replacement hardware if the exact same model is no longer sold?",
                "lessonId": null
              },
              {
                "text": "How do we handle BitLocker or disk encryption keys if a machine needs a bare-metal restore?",
                "lessonId": null
              },
              {
                "text": "Have you ever tested a bare-metal recovery for a business like ours, and what evidence report can you share?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today Established provider services cover bare-metal recovery for provider-backed clients. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Portability",
                "lessonId": "bc-m05-09"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What makes bare-metal recovery different from file and folder recovery?",
                "a": "Bare-metal recovery restores the entire operating system, applications, settings, and data onto blank hardware, not just user files."
              },
              {
                "q": "A server's motherboard burns out and you buy a new replacement server with nothing installed on it. Which recovery method brings the whole system back?",
                "a": "Bare-metal recovery."
              },
              {
                "q": "Why should you ask a provider about restoring onto different hardware?",
                "a": "Because when old hardware dies, the exact same model is often discontinued, so your image needs to work on newer replacement parts."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m05-05",
    "kind": "lesson",
    "moduleId": "m05",
    "moduleTitle": "Recovery Fundamentals",
    "title": "Recovery Time Objective (RTO)",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Available today",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Recovery Time Objective, or RTO, is the maximum amount of time your business can afford for a system to be down after an outage before real harm occurs. It is a clock target measured from the moment a failure happens until people can use the system again."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "RTO is the number a founder should set first, because it decides what you spend. Keeping a system down for a day costs far less to protect against than keeping it down for only a few minutes. Without a clear RTO for each core system, you either overspend on fast recovery tools you do not need or discover during an emergency that your cheap backup takes days to restore while payroll and customer trust drain away."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Leadership sets an RTO for each system based on how painful downtime is for that part of the business, such as billing, email, or production. The technology team then matches each RTO with the right backup and recovery method—like instant virtualization for urgent systems or standard restores for less urgent ones—and measures real restore times during drills."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Imagine Desert Bloom Distribution, a fictional regional beverage distributor. Their warehouse shipping software cannot be offline during morning truck loading without delaying deliveries and spoiling perishable orders, so the founder sets a short RTO for that system. By contrast, their internal marketing archive can wait a couple of days without hurting revenue, so it gets a much longer RTO. Setting two different targets lets the company invest in fast recovery where trucks depend on it while keeping costs sensible everywhere else."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Have we documented a clear RTO for each of our critical systems, rather than using one vague target for everything?",
                "lessonId": null
              },
              {
                "text": "Does our current backup and recovery setup actually meet our stated RTOs in real life?",
                "lessonId": null
              },
              {
                "text": "How do you measure actual restore times during recovery drills, and how are passes or failures recorded?",
                "lessonId": null
              },
              {
                "text": "Can we see a dated drill report showing whether our systems met their RTO targets?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE stores RTO targets per client and per plan, with presets and plain wording, measures restore time, and marks recovery drills as pass or fail against those targets. DE delivers the underlying backup and restore execution through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Recovery Point Objective (RPO)",
                "lessonId": "bc-m05-06"
              },
              {
                "text": "Service Level Agreement (SLA)",
                "lessonId": "bc-m06-09"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What does Recovery Time Objective (RTO) measure?",
                "a": "How long a system can be down after an outage before serious business damage occurs."
              },
              {
                "q": "Why shouldn't every system in a company automatically have the shortest possible RTO?",
                "a": "Shorter RTOs cost more; setting targets by business impact lets you spend on fast recovery only where downtime truly hurts."
              },
              {
                "q": "How can you tell whether your provider's RTO promise is realistic?",
                "a": "Ask for a dated drill report showing measured restore times and whether the drill passed or failed against the target."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m05-06",
    "kind": "lesson",
    "moduleId": "m05",
    "moduleTitle": "Recovery Fundamentals",
    "title": "Recovery Point Objective (RPO)",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Available today",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Recovery Point Objective, or RPO, is how much recent data your business can afford to lose in a failure, measured in time. If your last clean backup ran at midnight and a server crashes at noon, you lose the morning's work—that gap is your RPO."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "A nightly backup means a one-day RPO. As a founder, you should ask whether your business can live with losing a full day of invoices, orders, patient notes, or design changes. Some teams can easily re-enter a day's paperwork, while others would face angry customers, billing disputes, or compliance headaches. Setting your RPO forces an honest conversation about how often backups must run so data loss stays within a limit you can accept."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "RPO is driven by backup frequency. Taking backups once every night creates up to a full day of potential data loss, while backing up every hour shrinks that window to an hour. Monitoring tools then watch backup schedules and flag whenever a missed or delayed job pushes the gap past your target."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Pinecrest Accounting, a fictional twelve-person tax and bookkeeping firm. During tax season, staff enter client receipts and payroll adjustments all day long. The managing partner realizes that a single nightly backup leaves them exposed to losing an entire day of billable work across twelve desks if a server fails at five o'clock. After reviewing their RPO, the firm moves their accounting server to more frequent backups during business hours so any outage costs at most a small slice of recent entries rather than a whole day."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "What is our current RPO for each critical system based on how often backups actually run?",
                "lessonId": null
              },
              {
                "text": "Will your system warn us if a backup schedule is too infrequent to meet our RPO target?",
                "lessonId": null
              },
              {
                "text": "How do you track whether backups succeeded recently, and what happens if a job fails quietly?",
                "lessonId": null
              },
              {
                "text": "Can you show us a freshness report or readiness score proving our recent backups are meeting our RPO?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE stores RPO targets, warns when a backup schedule cannot meet them, tracks last-success freshness, and includes that freshness in the client readiness score. DE delivers the underlying backup jobs through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Recovery Time Objective (RTO)",
                "lessonId": "bc-m05-05"
              },
              {
                "text": "Scheduling",
                "lessonId": "bc-m01-11"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What is the difference between RPO and RTO?",
                "a": "RPO measures how much recent data you can afford to lose (measured in time back to the last backup), while RTO measures how long you can afford to be down."
              },
              {
                "q": "A company only backs up its order database once every night at midnight. What is its RPO?",
                "a": "One day (up to twenty-four hours of lost orders if a failure happens right before the next backup)."
              },
              {
                "q": "What should a good backup platform do if your schedule does not run often enough to match your RPO?",
                "a": "It should warn you that the schedule cannot meet your RPO target and track last-success freshness."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m05-07",
    "kind": "lesson",
    "moduleId": "m05",
    "moduleTitle": "Recovery Fundamentals",
    "title": "Restore verification and boot testing",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Restore verification and boot testing mean proving that a backup actually restores and starts up, rather than assuming it works because a backup job finished without errors. In many setups, this includes booting the backed-up machine in a test area and capturing a screenshot of the login screen as proof."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "An untested backup is a hope, whereas a verified backup is evidence. Many companies only find out a backup was corrupt, incomplete, or missing a key disk on the day a server fails. By then it is too late. Regular boot testing catches silent problems early—before an outage—and gives owners, auditors, and cyber insurers dated proof that their backups can actually run."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "After a scheduled backup finishes, verification tools spin up the saved image in an isolated test environment and watch it start. Once the operating system reaches the login prompt, the system records a pass result and saves a screenshot or report without touching the live production machine."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Redrock Medical Supply, a fictional regional equipment distributor. Their nightly backup log showed green checkmarks for months, so leadership felt safe. When a new provider ran an actual boot test on those backups, the restored server stalled at a missing boot partition error because an older drive had never been included in the job. Catching that gap during a routine boot test gave the team time to fix the backup scope on a calm afternoon instead of discovering it during a real emergency."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Do you test that our backups can actually boot, or do you only check that the backup copy job finished?",
                "lessonId": null
              },
              {
                "text": "How often are boot tests performed on our critical servers?",
                "lessonId": null
              },
              {
                "text": "Do you capture screenshots or dated logs from each test so we have evidence for management and insurance renewals?",
                "lessonId": null
              },
              {
                "text": "Can you show us the most recent boot verification report for our systems?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Bootability",
                "lessonId": "bc-m05-08"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "Why isn't a \"backup completed\" email enough to prove you can recover?",
                "a": "A job can finish copying files and still fail to start up if key system partitions or boot files were missed or corrupted."
              },
              {
                "q": "What kind of evidence does a good boot test produce?",
                "a": "A dated verification report and often a screenshot showing the restored machine reached a working login screen."
              },
              {
                "q": "A business has green backup logs every night, yet has never booted a restored image. What is the risk?",
                "a": "They are relying on hope rather than evidence and may discover a broken restore only during a real outage."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m05-08",
    "kind": "lesson",
    "moduleId": "m05",
    "moduleTitle": "Recovery Fundamentals",
    "title": "Bootability",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Bootability is whether a restored system actually starts up and reaches a working login screen. It is the difference between having all your files sitting on a disk and having a computer or server that can power on and run your business."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "A restored disk that does not boot is not a recovery. If a server crashes and the restored copy freezes at a black screen, your staff is still locked out of applications and customer records while technicians scramble to rebuild the operating system. Checking bootability in advance protects you from nasty surprises on recovery day and keeps downtime predictable."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "For a restored machine to boot, the backup must capture hidden startup partitions, operating system files, and hardware drivers—not just user folders. Bootability checks confirm that those startup pieces work together cleanly when the image is powered on in a test or recovery environment."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Imagine Harborview Property Management, a fictional twenty-person real estate office. Their office manager backed up only the shared folders holding leases and accounting files, assuming that was enough. When the server's main drive failed, the team bought a new server and copied the folders back, only to realize the property management software and database engine would not run without the operating system and registry settings that had never been backed up. Switching to full-image backups with regular bootability checks ensured their next recovery would actually start up ready to work."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Are our critical systems backed up in a way that preserves full bootability, not just loose files?",
                "lessonId": null
              },
              {
                "text": "How do you test whether a restored machine actually reaches a working login screen?",
                "lessonId": null
              },
              {
                "text": "If a bootability check fails, who gets alerted and how fast is it investigated?",
                "lessonId": null
              },
              {
                "text": "Can you show us a recent bootability test result or screenshot for our primary server?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE imports bootability results from established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Restore verification and boot testing",
                "lessonId": "bc-m05-07"
              },
              {
                "text": "Bare-metal recovery",
                "lessonId": "bc-m05-04"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What does bootability mean in plain words?",
                "a": "Whether a restored system actually starts up and reaches a working login screen."
              },
              {
                "q": "Why can a file-only backup fail a bootability test?",
                "a": "Because file-only backups skip the hidden startup partitions, operating system files, and installed software needed to start the machine."
              },
              {
                "q": "What should you ask to see as proof of bootability?",
                "a": "A recent bootability test result or screenshot showing the restored system reached a working login screen."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m05-09",
    "kind": "lesson",
    "moduleId": "m05",
    "moduleTitle": "Recovery Fundamentals",
    "title": "Portability",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Portability means being able to restore a backed-up system onto any hardware, virtual platform, or cloud environment from one image format. Instead of locking your backup to one specific server model or one vendor's platform, a portable backup can move wherever you need it to run."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Portability keeps you from being stuck with a single vendor or a single type of machine on your worst day. During a major outage or supply-chain shortage, you might not be able to buy the exact same server model, or you may need to run temporarily in the cloud while your office is repaired. If your backups are trapped in a rigid format, you lose time and leverage when you need flexibility most."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Portable backup systems store machines in a standard or convertible image format rather than tying them to one piece of hardware. When recovery is needed, a converter or restore tool adapts that image so it can start on a new physical server, a hypervisor like VMware, Hyper-V, or Proxmox, or a cloud host."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Picture Ironwood Manufacturing, a fictional thirty-five-person metal fabrication shop. A water pipe bursts above their server closet, ruining their older physical server. The exact model has been out of production for years, and a new physical server will take days to ship. Because their backups are portable, their recovery team converts the server image to run temporarily on a spare hypervisor host and later moves it onto the brand-new hardware once it arrives. Production schedules stay on track without waiting for discontinued parts."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Can our backups be restored to different hardware models, virtual platforms, and cloud hosts if needed?",
                "lessonId": null
              },
              {
                "text": "Are our backup images stored in a format we can move if we ever change platforms or providers?",
                "lessonId": null
              },
              {
                "text": "What happens if our current server model is discontinued when it fails—can you still bring it back?",
                "lessonId": null
              },
              {
                "text": "Have you tested converting or restoring an image across different platforms, and can you share an example report?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup and recovery through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Instant virtualization",
                "lessonId": "bc-m05-10"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What problem does backup portability solve?",
                "a": "It prevents your business from being locked into one vendor, one cloud, or one discontinued hardware model during an emergency."
              },
              {
                "q": "Your office server is destroyed and the manufacturer no longer sells that model. Why does portability matter?",
                "a": "A portable backup can be restored onto different replacement hardware or a virtual or cloud platform instead."
              },
              {
                "q": "What is a good evidence question to ask a provider about portability?",
                "a": "Ask whether they have tested restoring or converting an image across different hardware or virtual platforms and can share an example report."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m05-10",
    "kind": "lesson",
    "moduleId": "m05",
    "moduleTitle": "Recovery Fundamentals",
    "title": "Instant virtualization",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Instant virtualization means starting a backed-up machine as a virtual machine, either locally on a backup appliance or in the cloud, instead of waiting for a full restore onto new hardware. Your team uses the temporary virtual copy right away while permanent repairs happen separately."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Instant virtualization gets people working again in minutes while the real repair happens in the background. Waiting hours or days for a large server to copy back onto new disks can halt billing, shipping, and customer service. By spinning up a virtual copy from the backup itself, leadership shrinks downtime dramatically without rushing the permanent hardware fix."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Rather than copying terabytes of data back onto a production drive before anyone can log in, the recovery platform mounts the backup image directly and runs it as a virtual machine. Once the business is running on that temporary virtual machine, technicians can repair or replace the failed hardware and move the workload back later."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Brightpath Clinics, a fictional outpatient physical therapy group with three locations. On Monday at eight in the morning, the storage array in their central billing server fails. A full bare-metal copy onto replacement drives would keep the front desks offline all day. Instead, their provider uses instant virtualization to boot the billing server from the latest backup as a virtual machine. Therapists and billing staff are back in the system within minutes, while replacement hardware is ordered and installed calmly after hours."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Which of our servers are eligible for instant virtualization, and can they run both locally and in the cloud?",
                "lessonId": null
              },
              {
                "text": "How much computing capacity is available if two or three critical servers need to be virtualized at the same time?",
                "lessonId": null
              },
              {
                "text": "How do users connect to a virtualized server if the main office network is damaged?",
                "lessonId": null
              },
              {
                "text": "Once permanent hardware is ready, how do you move our new data back without losing work?",
                "lessonId": null
              },
              {
                "text": "Can you show us a dated test log from an instant virtualization drill?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Sandbox restores",
                "lessonId": "bc-m05-11"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "How does instant virtualization save time compared to a traditional full restore?",
                "a": "It runs the backed-up machine directly as a virtual machine in minutes instead of waiting for all the data to copy onto new hardware first."
              },
              {
                "q": "A company's main server dies at the start of the workday. What does instant virtualization let the staff do?",
                "a": "Keep working on a temporary virtual copy of the server while permanent hardware repairs happen in the background."
              },
              {
                "q": "What follow-up question should you ask about running on a virtualized machine?",
                "a": "Ask how new data created while running virtually will be moved back onto permanent hardware later."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m05-11",
    "kind": "lesson",
    "moduleId": "m05",
    "moduleTitle": "Recovery Fundamentals",
    "title": "Sandbox restores",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "A sandbox restore means restoring a backup into an isolated test environment that is completely separated from your live business network. You can power on the restored machine, inspect files, or test changes without any risk of touching production systems."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "A sandbox restore is the safe way to check a backup, test a risky software patch, or inspect a suspect machine after a security scare. If you restore an infected or broken machine straight onto your office network, you can spread malware or cause IP and naming conflicts with live servers. An isolated sandbox lets your team verify what is inside a backup before letting it anywhere near real customers or staff."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "The recovery platform boots a copy of the backup inside a walled-off virtual network that cannot talk to your office or the public internet unless explicitly allowed. Technicians can log into that isolated copy, check that applications open cleanly, or test an update, and then discard the test machine when finished."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Imagine Oakridge Financial Advisors, a fictional fifteen-person wealth management firm. After a suspicious email alert, the team wants to confirm whether an older server backup is clean before using it, and they also want to test a major accounting software upgrade before running it live. Their provider boots a sandbox restore from the backup in an isolated environment. The team inspects the restore, confirms the upgrade runs smoothly, and never puts client-facing systems at risk during the check."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Can you restore our systems into an isolated sandbox environment that cannot reach our live network?",
                "lessonId": null
              },
              {
                "text": "Do you use sandbox restores before bringing a machine back after a suspected security incident?",
                "lessonId": null
              },
              {
                "text": "Can we request a sandbox restore to test major software updates or verify old financial archives?",
                "lessonId": null
              },
              {
                "text": "Can you share an example report or log from a recent sandbox restore test?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Cleanroom recovery",
                "lessonId": "bc-m08-09"
              },
              {
                "text": "Restore verification and boot testing",
                "lessonId": "bc-m05-07"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What makes a sandbox restore different from a normal production restore?",
                "a": "It runs in an isolated test environment separated from your live network so it cannot affect production systems."
              },
              {
                "q": "Why is a sandbox restore helpful after a security scare?",
                "a": "It lets technicians inspect a backup for trouble in isolation before reconnecting it to the live business network."
              },
              {
                "q": "Name another practical use for a sandbox restore besides checking for security issues.",
                "a": "Testing a risky software update or patch on a copy of your real system before applying it to production."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m06-overview",
    "kind": "overview",
    "moduleId": "m06",
    "moduleTitle": "Business Continuity & Disaster Recovery Concepts",
    "title": "BCDR Concepts overview",
    "minutes": 5,
    "status": "available",
    "sourceStatus": "overview",
    "sections": [
      {
        "heading": "Cover",
        "blocks": [
          {
            "type": "p",
            "text": "**BCDR Concepts**"
          },
          {
            "type": "p",
            "text": "After reading this module, you will be able to decide how long the business can be down, what continuity and recovery services it needs, and what a provider's promises about availability and service levels are really worth."
          }
        ]
      },
      {
        "heading": "The business question",
        "blocks": [
          {
            "type": "p",
            "text": "If something big goes wrong, how long can we keep serving customers, how long will our systems be down, and who is accountable for getting us back?"
          }
        ]
      },
      {
        "heading": "Five terms to know",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Business continuity and disaster recovery (BCDR) — The plans and tools for keeping the business running and recovering IT when something big goes wrong.",
                "lessonId": "bc-m06-01"
              },
              {
                "text": "Business continuity — Keeping critical work going during a disruption, with or without IT.",
                "lessonId": "bc-m06-04"
              },
              {
                "text": "Disaster Recovery as a Service (DRaaS) — A service that runs your systems from a cloud copy when yours go down.",
                "lessonId": "bc-m06-02"
              },
              {
                "text": "Resiliency — How well the business absorbs a hit and keeps functioning.",
                "lessonId": "bc-m06-05"
              },
              {
                "text": "Service Level Agreement (SLA) — The written promise about service, such as response and recovery times.",
                "lessonId": "bc-m06-09"
              }
            ]
          }
        ]
      },
      {
        "heading": "What good looks like",
        "blocks": [
          {
            "type": "p",
            "text": "A well-run business knows which work must continue no matter what and has a written continuity plan for people, phones, and processes. Its recovery targets are written down, and a managed backup service or disaster recovery service is matched to those targets. Availability and uptime claims are understood in hours, not just percentages, and clustering is recognized as protection against hardware failure but not against deletion or attack. Every service promise is in writing, with a clear remedy if it is missed, and the plan is exercised and improved."
          }
        ]
      },
      {
        "heading": "What goes wrong",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "**The promise with no remedy:** A clinic signed a service agreement that mentioned \"fast recovery\" but gave no recovery time and no remedy. When an outage lasted days, the agreement gave them nothing to hold the provider to.",
                "lessonId": null
              },
              {
                "text": "**The cluster that did not help:** A distributor relied on clustered servers for protection. When ransomware encrypted shared data, every machine in the cluster saw the same damaged files, and the business had to fall back on backups.",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "Ask your provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Do we have a written continuity and disaster recovery plan, and when was it last exercised?",
                "lessonId": null
              },
              {
                "text": "Which of our systems would run from a cloud copy if our office or servers went down, and how quickly?",
                "lessonId": null
              },
              {
                "text": "What recovery time and response time does our service agreement promise, and what is the remedy if it is missed?",
                "lessonId": null
              },
              {
                "text": "How is availability of the backup and recovery service measured and reported to us?",
                "lessonId": null
              },
              {
                "text": "What protects us from deletion or ransomware, beyond hardware redundancy such as clustering?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "Where DE is today",
        "blocks": [
          {
            "type": "status",
            "items": [
              {
                "title": "Business continuity and disaster recovery (BCDR)",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Disaster Recovery as a Service (DRaaS)",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Backup as a Service (BaaS)",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Business continuity",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Resiliency",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Availability",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Uptime",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Clustering",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Service Level Agreement (SLA)",
                "status": "available",
                "lessonId": null
              }
            ]
          },
          {
            "type": "p",
            "text": "Today DE delivers backup and disaster recovery through established provider services and tracks targets, plans, recovery runs, and drills in DE's Data & Recovery tools."
          }
        ]
      },
      {
        "heading": "Your next step",
        "blocks": [
          {
            "type": "p",
            "text": "Write down the three business activities that must continue during any disruption, and the longest each can stop before real harm. Then pull out your service agreement and check what recovery and response times it actually promises. To review your continuity and recovery plan with Digerati Experts, call PHONE."
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m06-01",
    "kind": "lesson",
    "moduleId": "m06",
    "moduleTitle": "Business Continuity & Disaster Recovery Concepts",
    "title": "Business continuity and disaster recovery (BCDR)",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Business continuity and disaster recovery (BCDR) is the combination of plans, people, and technology that keeps a company operating and restores its IT systems when something major goes wrong. Business continuity focuses on keeping critical work moving during a disruption, while disaster recovery focuses on bringing computers, data, and software back online. Together, they turn an unexpected crisis into a manageable set of decisions."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Backup is only one part of survival. A copy of your files sitting in storage does not tell your team who calls customers, how payroll gets processed, or which server comes back first when the office loses power or suffers a cyberattack. BCDR is the full answer to the board's two hardest questions: how long are we down, and what do we lose? Without a unified plan, leaders spend critical hours improvising while revenue stalls, staff sit idle, and insurers or auditors ask why basic safeguards were missing."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "A BCDR program starts by listing your essential business functions and setting clear recovery targets for each one. Backup and recovery tools protect the underlying data and systems, while written plans guide staff on how to keep serving customers until normal operations return. Regular practice ensures the people and the technology actually work together when stress is high."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Summit Ridge Dental Group, a fictional three-location practice with thirty staff. When a burst pipe floods the main server closet at their flagship clinic, their scheduling and imaging systems go dark. Because they have a BCDR plan in place, the office manager follows a prepared checklist to route patient calls to a sister clinic, while their IT provider restores the core server environment in the cloud. Patients are seen with minimal confusion, and the practice avoids days of lost appointments."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Beyond backing up our files, how do your services support our broader business continuity and disaster recovery plan?",
                "lessonId": null
              },
              {
                "text": "Have we documented which systems must come back first, and how long each one is allowed to be offline?",
                "lessonId": null
              },
              {
                "text": "Can you show us the written recovery plan and the date of the most recent disaster recovery drill?",
                "lessonId": null
              },
              {
                "text": "When a major outage happens, who leads the technical recovery and how often do they update our leadership team?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup and disaster recovery through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Recovery Time Objective (RTO)",
                "lessonId": "bc-m05-05"
              },
              {
                "text": "Recovery Point Objective (RPO)",
                "lessonId": "bc-m05-06"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "How does BCDR differ from having a basic backup?",
                "a": "Backup only stores copies of data, whereas BCDR combines plans, people, and recovery tools to keep the business operating and bring systems back in the right order."
              },
              {
                "q": "Your company has nightly backups, but no one knows who notifies clients or which system should be restored first during an outage. What is missing?",
                "a": "A business continuity and disaster recovery plan that aligns people, priorities, and recovery targets with those backups."
              },
              {
                "q": "What evidence can you ask a provider for to verify that a BCDR plan works in practice?",
                "a": "A written recovery plan along with dated records from the most recent disaster recovery drill."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m06-02",
    "kind": "lesson",
    "moduleId": "m06",
    "moduleTitle": "Business Continuity & Disaster Recovery Concepts",
    "title": "Disaster Recovery as a Service (DRaaS)",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Disaster Recovery as a Service (DRaaS) is a managed service that runs your company's servers and systems from a cloud copy when your own hardware or office goes down. Instead of buying and maintaining a second physical server room, you rely on a provider's cloud infrastructure to host temporary working versions of your machines. When your primary systems are repaired or replaced, operations move back."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Building a private backup site is expensive and takes dedicated specialists to maintain. For small and midsize organizations, DRaaS is often the most practical way for a lean team to gain real disaster recovery capability. It keeps your staff working during a hardware failure, building outage, or cyber incident without forcing you to own idle spare equipment. That continuity protects customer trust, cash flow, and contractual commitments when waiting days for replacement parts is not an option."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "DRaaS continuously copies your server images to a secure cloud environment maintained by the provider. If your local systems fail, those cloud copies are started remotely so authorized employees can keep working over an encrypted connection. Once your local environment is healthy again, any new work completed in the cloud is synchronized back."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Copperline Architecture, a fictional eighteen-person design firm. Late on a Sunday evening, an electrical surge damages their main office file and project server, leaving the hardware unbootable before a Monday client presentation. Rather than canceling meetings while waiting for a replacement server to ship, their provider activates DRaaS in the cloud. The architects log in remotely Monday morning, open their project models, and deliver the presentation on schedule while new office hardware is ordered."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Which of our servers and applications are covered by DRaaS, and which ones would stay offline during a local outage?",
                "lessonId": null
              },
              {
                "text": "How long does it typically take to start our systems in the cloud, and how will staff connect to them?",
                "lessonId": null
              },
              {
                "text": "Can you show us a recent test log or screenshot proving our systems successfully started in the cloud recovery environment?",
                "lessonId": null
              },
              {
                "text": "What happens when we are ready to move operations back to our repaired or new office hardware?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE tracks disaster recovery as a service (DRaaS) delivered by established provider services."
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What problem does DRaaS solve for a smaller organization?",
                "a": "It provides real disaster recovery capability by running systems in a provider's cloud without requiring the business to buy and maintain a second physical site."
              },
              {
                "q": "A storm knocks out power to your office for several days, but your team still needs access to your accounting and project servers. How does DRaaS help?",
                "a": "The provider starts cloud copies of those servers so staff can keep working remotely until the office is back online."
              },
              {
                "q": "What proof should you ask a provider for before relying on DRaaS?",
                "a": "A recent test log or screenshot showing that your actual systems have successfully started in the cloud recovery environment."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m06-03",
    "kind": "lesson",
    "moduleId": "m06",
    "moduleTitle": "Business Continuity & Disaster Recovery Concepts",
    "title": "Backup as a Service (BaaS)",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Backup as a Service (BaaS) is backup delivered and managed as a recurring monthly service instead of storage equipment and software you buy and run yourself. A provider supplies the software, offsite cloud storage, monitoring, and support needed to protect your business data. You pay for the protection you use rather than managing hardware lifecycles and storage capacity in-house."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "When backup is treated as a one-time hardware purchase, it is easy for drives to fill up, software licenses to lapse, and nobody to notice when jobs quietly stop running. BaaS turns a complex technical project into a predictable monthly operating expense with someone clearly accountable for results. Leaders gain clear visibility into what is protected, avoid surprise capital purchases, and ensure that a dedicated team is watching for failures every day."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Under a BaaS model, lightweight backup agents or connectors send encrypted copies of your files, servers, or cloud workspace data to managed offsite storage. The provider monitors backup jobs, handles storage growth, and helps restore data when something is lost or damaged. Your internal staff focuses on running the business instead of babysitting backup drives."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Brightpath Physical Therapy, a fictional clinic with two offices and twenty-two employees. For years, the clinic relied on external hard drives swapped by an office manager, until a drive failed right when an employee accidentally deleted a billing folder. Switching to BaaS replaced the manual routine with automated offsite backups watched by a managed provider. When a laptop died a few months later, the clinic had its files restored quickly without buying or troubleshooting backup hardware."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "What is included in our monthly BaaS service, and are there extra charges when we need to restore large amounts of data?",
                "lessonId": null
              },
              {
                "text": "Who monitors our backups each day, and how quickly are failures escalated during business hours?",
                "lessonId": null
              },
              {
                "text": "Can you show us a monthly backup summary report that lists every protected system and its latest successful backup?",
                "lessonId": null
              },
              {
                "text": "Do we have a choice of where our backup data is stored, and what happens to our data if we ever change providers?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE resells and manages provider backup services today."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Service Level Agreement (SLA)",
                "lessonId": "bc-m06-09"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What is the main business advantage of BaaS compared to buying your own backup hardware?",
                "a": "It turns backup from a one-time capital project into a predictable monthly service with clear accountability and ongoing management."
              },
              {
                "q": "Why is manual drive-swapping risky for a growing office?",
                "a": "Drives can be forgotten, damaged, or left unmonitored, leaving the business unprotected when a real restore is needed."
              },
              {
                "q": "What evidence can you request to confirm a BaaS provider is actually protecting every system?",
                "a": "A regular backup summary report listing every covered system and the status of its most recent successful backup."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m06-04",
    "kind": "lesson",
    "moduleId": "m06",
    "moduleTitle": "Business Continuity & Disaster Recovery Concepts",
    "title": "Business continuity",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Business continuity is the practice of keeping critical work going during a disruption, whether or not your IT systems are available. It covers how your people communicate, where they work, and which manual or backup processes keep customers served when normal tools fail. IT recovery is an essential piece, but business continuity looks at the entire operation."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "A company can have perfect backups and still grind to a halt if nobody knows how to answer phones, access emergency vendor contacts, or authorize payroll during an outage. Business continuity protects revenue, customer relationships, and employee confidence by planning for the human and operational side of a crisis. When leadership knows how orders will be taken and who is in charge of customer updates, a major disruption becomes an inconvenience rather than an existential threat."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Business continuity begins by identifying the few core activities your business cannot pause without serious harm. Teams document simple fallback workflows—such as forwarding phone lines, using offline forms, or working from alternate locations—and assign clear roles to key leaders. Short practice exercises confirm that everyone knows their part before a real emergency arrives."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Meadowbrook Catering, a fictional thirty-person event company. On a busy Friday morning, a fiber cut knocks out internet and office phones across their commercial kitchen and dispatch desk. Because they have a business continuity plan, the operations lead immediately switches incoming calls to mobile phones and prints the weekend delivery schedules from an offline copy. Drivers complete every delivery on time while the telecom carrier repairs the line."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "How do your recovery plans account for our non-IT needs, such as phone routing, vendor contacts, and remote work?",
                "lessonId": null
              },
              {
                "text": "Who is responsible for keeping our continuity contacts and emergency procedures up to date?",
                "lessonId": null
              },
              {
                "text": "Can you share our current documented continuity plan and show when it was last reviewed or practiced?",
                "lessonId": null
              },
              {
                "text": "If our office building is inaccessible, how do our staff reach critical systems and customer records?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE records targets, runbooks, and drills per client. DE delivers backup and recovery capabilities through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Business continuity and disaster recovery (BCDR)",
                "lessonId": "bc-m06-01"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "Why is IT recovery only one thread of business continuity?",
                "a": "Because keeping critical work going also depends on phones, people, communication, and manual fallback processes while systems are being restored."
              },
              {
                "q": "A winter storm closes your office building, though your cloud apps still work. Why is this a business continuity question?",
                "a": "Staff need clear plans for working remotely, routing calls, and coordinating deliveries even when the physical office is unavailable."
              },
              {
                "q": "What document or record should you ask to see to know your continuity plan is current?",
                "a": "The written continuity plan itself, along with the date it was last reviewed or practiced."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m06-05",
    "kind": "lesson",
    "moduleId": "m06",
    "moduleTitle": "Business Continuity & Disaster Recovery Concepts",
    "title": "Resiliency",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Resiliency is how well a business absorbs a shock—such as a cyberattack, hardware failure, or utility outage—and keeps functioning without lasting harm. Rather than focusing on a single tool, resiliency measures the combined strength of your backups, security controls, recovery speed, and team readiness. A resilient organization bends under pressure instead of breaking."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "When boards, lenders, and cyber insurers ask about backup, what they are really asking about is resiliency. They want to know whether a single bad day will force your company to miss payroll, breach customer contracts, or shut its doors. Investing in resiliency lowers the financial impact of disruptions, strengthens your position during insurance renewals, and signals to enterprise clients that your business is dependable even in a crisis."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Resiliency is built by removing single points of failure across both technology and daily operations. Businesses pair protected, tested backups with clear continuity plans, staff awareness, and fast recovery options. Regular reviews highlight weak spots so they can be fixed before an incident exposes them."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Northstar Precision Machining, a fictional forty-five-person manufacturer. When a ransomware attempt hits a shop-floor workstation, automated security controls isolate the device, while clean, protected backups let their IT team restore the affected files quickly. Production schedules shift slightly for one afternoon, but customer shipments leave on time. Because the company built resiliency across security, backups, and staff training, the incident never becomes a public crisis."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "How do you measure our overall recovery readiness rather than just whether last night's backup ran?",
                "lessonId": null
              },
              {
                "text": "Where are the biggest single points of failure in our current IT and backup setup?",
                "lessonId": null
              },
              {
                "text": "Can you show us a readiness report or grade that summarizes our strengths and remaining gaps?",
                "lessonId": null
              },
              {
                "text": "What concrete steps would improve our resiliency most over the next quarter?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE shows a readiness grade per client. DE delivers underlying backup and recovery services through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Business continuity",
                "lessonId": "bc-m06-04"
              },
              {
                "text": "Reporting",
                "lessonId": "bc-m11-05"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What are boards and cyber insurers really asking about when they ask about your backups?",
                "a": "They are asking about resiliency—whether your business can absorb a disruption and keep operating without major financial or customer damage."
              },
              {
                "q": "Why is having a recent backup not the same as being resilient?",
                "a": "Resiliency requires tested recovery, security protections, clear plans, and no hidden single points of failure, not just stored files."
              },
              {
                "q": "What evidence can you ask a provider for to understand your current resiliency?",
                "a": "A readiness report or grade that highlights what is well protected and where gaps remain."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m06-06",
    "kind": "lesson",
    "moduleId": "m06",
    "moduleTitle": "Business Continuity & Disaster Recovery Concepts",
    "title": "Availability",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Availability is the share of time a system, application, or backup service is up, reachable, and usable by the people who depend on it. High availability means a system stays accessible even when individual parts fail or routine maintenance happens. It measures whether your team can actually get its work done when it logs in."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Most leaders ask how much data could be lost in a crash, but availability asks a different question: how much downtime per year is acceptable for your business? Every hour an ordering portal, billing tool, or backup console is unavailable slows down revenue, frustrates customers, and leaves employees waiting. Understanding your availability needs helps you avoid paying for ultra-expensive infrastructure on low-priority tools while ensuring your core systems stay open when customers expect them."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Availability depends on reliable hardware, redundant network paths, and careful maintenance scheduling so updates do not take critical systems offline during work hours. Providers track when services are reachable versus when outages occur. Comparing those numbers against your business hours shows whether the service meets your operational needs."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Clearview Dental Supply, a fictional twenty-person distributor that takes online orders from clinics across the region. Their owner assumed their order portal was always available until an unannounced daytime maintenance window took it offline during a peak ordering afternoon. After reviewing how much downtime their business could tolerate, they required their provider to schedule maintenance outside business hours and monitor portal availability continuously. Orders stayed steady, and customers stopped calling about dead links."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "What availability target do you commit to for both our business systems and our backup service?",
                "lessonId": null
              },
              {
                "text": "Does planned maintenance count against your availability target, and when are updates scheduled?",
                "lessonId": null
              },
              {
                "text": "Can you show us an availability report or outage history from the past year?",
                "lessonId": null
              },
              {
                "text": "How are we notified if a critical service becomes unavailable during business hours?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Uptime",
                "lessonId": "bc-m06-07"
              },
              {
                "text": "Service Level Agreement (SLA)",
                "lessonId": "bc-m06-09"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What is the difference between asking about data loss and asking about availability?",
                "a": "Data loss asks how much recent work is missing after a crash, while availability asks how much total time a system is up and usable versus offline."
              },
              {
                "q": "Why should a business owner ask whether planned maintenance counts toward a provider's availability target?",
                "a": "Because frequent daytime maintenance can disrupt staff and customers even if the provider reports no unplanned outages."
              },
              {
                "q": "What evidence can you ask a provider for to verify their past availability?",
                "a": "A historical availability report or outage log covering the past year."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m06-07",
    "kind": "lesson",
    "moduleId": "m06",
    "moduleTitle": "Business Continuity & Disaster Recovery Concepts",
    "title": "Uptime",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Uptime is the measured amount of time a computer system, website, or cloud service is running and operational, usually shown as a percentage of total time. It is the practical yardstick behind claims of reliability. When a service goes down, that period is recorded as downtime."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "A high uptime percentage sounds comforting until you translate it into actual hours of lost work. Even a tiny fraction of downtime over a full year can add up to an entire workday offline—and if that outage lands during your busiest afternoon, the cost is far higher than the percentage suggests. Asking for the real uptime number and how it is measured protects you from vague marketing promises and helps you plan for realistic interruptions."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Automated monitoring tools check a system at regular intervals to verify that it responds as expected. Each check records whether the service is healthy or unreachable, and those results are totaled over a month or year. The resulting percentage shows how consistently the service stayed online."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Redrock Freight Brokers, a fictional fifteen-person logistics office. When evaluating a new cloud dispatch platform, the sales pitch promised \"industry-leading reliability\" without a specific number. Before signing, the founder asked for the platform's historical uptime log and learned that several unscheduled afternoon outages had occurred over the prior two quarters. Armed with those facts, the founder negotiated clear outage credits and kept a local backup plan ready before switching."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "What exact uptime percentage do you measure for our backup and recovery services, and over what period is it calculated?",
                "lessonId": null
              },
              {
                "text": "How is uptime measured—does it check whether users can actually log in, or only whether a server has power?",
                "lessonId": null
              },
              {
                "text": "Can you show us a live status page or historical uptime log we can review anytime?",
                "lessonId": null
              },
              {
                "text": "What happens if your measured uptime falls below the agreed target in a given month?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Availability",
                "lessonId": "bc-m06-06"
              },
              {
                "text": "Service Level Agreement (SLA)",
                "lessonId": "bc-m06-09"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "Why can a small difference in an uptime percentage matter so much to a business?",
                "a": "Because a tiny percentage over a full year still translates into hours of downtime, which can be costly if it happens during peak business hours."
              },
              {
                "q": "Two providers advertise high uptime, but one only measures whether servers have power while the other tests whether users can log in. Which measurement is more useful?",
                "a": "Testing whether users can actually log in, because a powered-on server that refuses logins is still unusable to your team."
              },
              {
                "q": "What evidence should a provider offer so you can verify uptime yourself?",
                "a": "A public or client-accessible status page or historical uptime log."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m06-08",
    "kind": "lesson",
    "moduleId": "m06",
    "moduleTitle": "Business Continuity & Disaster Recovery Concepts",
    "title": "Clustering",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Clustering is a setup where several servers or machines work together as a single system so another machine can take over automatically if one fails. Instead of relying on one physical computer to carry an entire workload, the job is shared or mirrored across a group. To employees and customers, the service keeps running even when one machine stops."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Clustering is a powerful defense against sudden hardware failure, such as a dead power supply or a bad system board, because it keeps critical applications running with little or no pause. However, leaders often mistake clustering for backup—and that mistake is costly. If someone accidentally deletes a database, or if ransomware encrypts files on one node, a cluster immediately copies that deletion or encryption to every other machine in the group. Clustering keeps you running through broken hardware, not through data loss or cyberattack."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "In a cluster, two or more machines stay connected and monitor each other's health continuously. If the active machine stops responding, a partner machine in the cluster picks up the workload automatically. Separate, protected backups are still required to restore clean data if files are corrupted or erased."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Valley Oak Medical Billing, a fictional thirty-five-person billing firm. They invested in a two-server cluster so a hardware failure would never halt claims processing. When a drive failed on the primary server, the second server took over seamlessly and staff noticed nothing. Months later, however, a corrupt software update scrambled their billing database across both clustered servers at once. Because they also kept separate immutable backups, their provider restored clean data from before the update."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Which of our systems use clustering for hardware resilience, and which ones rely on backup and restore instead?",
                "lessonId": null
              },
              {
                "text": "If our systems are clustered, how are our backups kept completely separate so deletion or ransomware cannot spread to them?",
                "lessonId": null
              },
              {
                "text": "Can you show us a test record demonstrating that a cluster failover and a separate backup restore both work?",
                "lessonId": null
              },
              {
                "text": "Do our business needs actually justify the cost of clustering, or is fast backup recovery enough?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What threat does clustering protect against?",
                "a": "Hardware failure, by allowing another machine in the group to take over automatically if one fails."
              },
              {
                "q": "Why is clustering not a replacement for backups?",
                "a": "Because clustering copies changes immediately—so accidental deletion, software corruption, or ransomware will spread across the cluster just as fast as normal work."
              },
              {
                "q": "What should you verify with a provider if your environment uses clustering?",
                "a": "That separate, protected backups exist outside the cluster and that both cluster failover and backup restores have been tested."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m06-09",
    "kind": "lesson",
    "moduleId": "m06",
    "moduleTitle": "Business Continuity & Disaster Recovery Concepts",
    "title": "Service Level Agreement (SLA)",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "A Service Level Agreement (SLA) is the written commitment between your business and a service provider that spells out expected service standards, such as response times, uptime, and recovery targets. It turns verbal assurances into clear, measurable terms. When something breaks, the SLA defines what the provider has agreed to deliver and what happens if they fall short."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "In an outage, vague promises like \"we will get right on it\" are useless. An SLA sets clear expectations before a crisis hits, so your leadership team knows how fast a provider will acknowledge an urgent ticket and what recovery window they are aiming for. Just as important, an SLA is only worth the remedy attached to it: if there are no service credits, escalation steps, or exit rights when targets are missed, the numbers on paper have no teeth."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "An SLA lists specific metrics—such as how fast support responds during business hours, how often backups run, or how quickly systems should be restored—along with how those metrics are tracked. Providers measure performance against the agreement and report results to the client. If performance drops below the agreed standard, the contract specifies the remedy."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Crestline Insurance Agency, a fictional twenty-person brokerage. Before renewing their IT contract, the owner read the fine print and realized the agreement listed an ambitious recovery target but included no reporting and no remedy if the target was missed. They asked the provider to add monthly SLA performance summaries and clear service credits for missed response commitments. When a server issue occurred later that year, the team received timely updates and met their recovery window."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "What specific response times and recovery targets are written into our SLA, and do they apply during business hours or around the clock?",
                "lessonId": null
              },
              {
                "text": "What remedy or credit applies if the provider misses those SLA commitments?",
                "lessonId": null
              },
              {
                "text": "Can you show us a sample monthly SLA report showing how actual performance compares to the agreement?",
                "lessonId": null
              },
              {
                "text": "Which events—such as natural disasters or third-party internet outages—are excluded from the SLA?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE stores recovery commitment wording. DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Recovery Time Objective (RTO)",
                "lessonId": "bc-m05-05"
              },
              {
                "text": "Availability",
                "lessonId": "bc-m06-06"
              },
              {
                "text": "Reporting",
                "lessonId": "bc-m11-05"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "Why does the prompt say an SLA is only worth the remedy attached to it?",
                "a": "Because without clear consequences—such as service credits, escalation rules, or contract remedies—a missed target carries no accountability."
              },
              {
                "q": "Your provider verbally promises a fast recovery, but the written contract only mentions ticket response time. Which one governs an outage?",
                "a": "The written SLA governs the relationship, so recovery expectations should be spelled out in writing."
              },
              {
                "q": "What evidence should you ask for to verify a provider is meeting their SLA?",
                "a": "A regular SLA performance report comparing actual response and recovery results against the written commitments."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m08-overview",
    "kind": "overview",
    "moduleId": "m08",
    "moduleTitle": "Ransomware Resilience & Immutability",
    "title": "Ransomware Resilience and Immutability overview",
    "minutes": 5,
    "status": "available",
    "sourceStatus": "overview",
    "sections": [
      {
        "heading": "Cover",
        "blocks": [
          {
            "type": "p",
            "text": "**Ransomware Resilience and Immutability**"
          },
          {
            "type": "p",
            "text": "After reading this module, you will be able to decide how your backups are protected from attackers who try to destroy them, how a clean restore point is chosen after an attack, and what evidence you should keep for insurers, counsel, and regulators."
          }
        ]
      },
      {
        "heading": "The business question",
        "blocks": [
          {
            "type": "p",
            "text": "If attackers get administrator access and try to delete or encrypt our backups before demanding payment, will at least one clean copy survive, and will we know which copy is safe to restore?"
          }
        ]
      },
      {
        "heading": "Five terms to know",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Immutability — Backups that cannot be changed or deleted during a set period, even by an administrator.",
                "lessonId": "bc-m08-01"
              },
              {
                "text": "Air gap — A backup copy isolated from your network and from your everyday credentials.",
                "lessonId": "bc-m08-05"
              },
              {
                "text": "Clean-point selection — Choosing the most recent restore point that is proven free of compromise.",
                "lessonId": "bc-m08-10"
              },
              {
                "text": "Cleanroom recovery — Restoring and inspecting a compromised machine in isolation, away from the live network.",
                "lessonId": "bc-m08-09"
              },
              {
                "text": "Quarantine — Holding a suspect restore point out of use until it has been cleared.",
                "lessonId": "bc-m08-15"
              }
            ]
          }
        ]
      },
      {
        "heading": "What good looks like",
        "blocks": [
          {
            "type": "p",
            "text": "A well-run business governs who can change backup settings and keeps backup credentials separate from everyday administrator accounts. It prevents destruction by locking backups with immutability, WORM storage, or Object Lock, and by keeping an air-gapped or vaulted copy. It hardens the backup system itself. It detects trouble early through anomaly detection and scanning of restore points. When responding, it preserves evidence, quarantines suspect points, and restores in a cleanroom from a chosen clean point. Afterward, it reviews what happened and improves the controls."
          }
        ]
      },
      {
        "heading": "What goes wrong",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "**The deleted backups:** An attacker used stolen administrator credentials to delete a firm's backups from the same console that managed them, because the backups were not locked and shared the same credentials. The firm had no clean copy left.",
                "lessonId": null
              },
              {
                "text": "**The reinfected restore:** A manufacturer restored its newest backup straight onto the live network after ransomware. The backup already held the attacker's tools, and the systems were encrypted again within days.",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "Ask your provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Are our backups immutable, and for how long? Can any administrator delete them early?",
                "lessonId": null
              },
              {
                "text": "Is there an air-gapped or vaulted copy that uses separate credentials from our everyday systems?",
                "lessonId": null
              },
              {
                "text": "Who can change backup retention or lock settings, and are we alerted when they do?",
                "lessonId": null
              },
              {
                "text": "After an attack, how would you decide which restore point is clean, and would it be restored in isolation first?",
                "lessonId": null
              },
              {
                "text": "Would evidence copies be preserved for insurers, counsel, or regulators?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "Where DE is today",
        "blocks": [
          {
            "type": "status",
            "items": [
              {
                "title": "Immutability",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "WORM storage",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Object Lock (locking)",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Compliance-mode locking",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Air gap",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Vaulting",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Tamper-proof backups",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Hardening",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Cleanroom recovery",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Clean-point selection",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Forensics",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Detection",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Anomaly detection",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Scanning restore points",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Quarantine",
                "status": "coming_soon",
                "lessonId": null
              }
            ]
          },
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Your next step",
        "blocks": [
          {
            "type": "p",
            "text": "Ask your provider to show you, in writing, whether your backups are locked against deletion, for how long, and whether a copy exists that your everyday administrator accounts cannot reach. To review your ransomware recovery readiness with Digerati Experts, call PHONE."
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m08-01",
    "kind": "lesson",
    "moduleId": "m08",
    "moduleTitle": "Ransomware Resilience & Immutability",
    "title": "Immutability",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Immutability means your backup files cannot be changed, overwritten, or deleted during a set retention period. Once a backup is written and locked, not even an administrator with full access can erase it early. It stays untouched until the timer you chose expires."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Modern attackers do not just lock up your office computers and servers. When they break in with stolen administrator passwords, they go straight for your backups first so you have no choice but to pay."
          },
          {
            "type": "p",
            "text": "Immutable backups survive that attack. Even if an intruder controls your main network and your backup console, they cannot wipe out your locked recovery copies. For a business owner, immutability is often the difference between a painful recovery weekend and losing the company. Cyber insurers also look closely at whether backups are immutable before issuing or renewing a policy."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "When a backup finishes writing to storage, the system attaches a time-based lock to the files. Until that lock date arrives, the storage system refuses every request to change or delete those files, regardless of who asks."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Harborview Dental, a fictional dental practice with two offices and a shared patient-records server. Over a holiday weekend, an attacker used a stolen administrator password to log into the office network, encrypt the main server, and open the backup console to delete the last month of backups."
          },
          {
            "type": "p",
            "text": "Because the practice kept immutable copies in cloud storage with a thirty-day lock, the deletion requests failed. The practice still had to rebuild its local server, which took a couple of days, but it restored every patient chart and billing record without paying a ransom."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Are our backups locked so that even an administrator cannot delete or shorten the retention period?",
                "lessonId": null
              },
              {
                "text": "Which copies are immutable—only cloud copies, or local copies too?",
                "lessonId": null
              },
              {
                "text": "What happens if someone tries to delete a locked backup early? Can you show me a recent test or log proving the storage refused the delete?",
                "lessonId": null
              },
              {
                "text": "How long is the lock period set for, and how does that match our recovery needs?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today Digerati Experts reads lock settings on client storage. DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "WORM storage",
                "lessonId": "bc-m08-02"
              },
              {
                "text": "Object Lock (locking)",
                "lessonId": "bc-m08-03"
              },
              {
                "text": "Air gap",
                "lessonId": "bc-m08-05"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What makes a backup \"immutable\"?",
                "a": "It cannot be changed, overwritten, or deleted during its set lock period, even by an administrator."
              },
              {
                "q": "Why do attackers target backups before encrypting office computers?",
                "a": "If they delete your backups first, you cannot restore your data and are pressured to pay the ransom."
              },
              {
                "q": "Suppose an intruder steals your IT administrator's password and tries to erase your cloud backups. What should happen if immutability is working properly?",
                "a": "The storage system should refuse the deletion request and keep the locked backups intact until their retention period ends."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m08-02",
    "kind": "lesson",
    "moduleId": "m08",
    "moduleTitle": "Ransomware Resilience & Immutability",
    "title": "WORM storage",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "WORM stands for \"write once, read many.\" It describes storage where data can be written one time and read as often as needed, but cannot be changed or erased until a set retention period ends."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "WORM storage is the technical foundation behind most ransomware-resistant backups and formal record retention rules. Without it, a backup is just another file on a drive that can be edited, corrupted, or wiped out."
          },
          {
            "type": "p",
            "text": "For a business owner, WORM storage protects two things at once: your ability to recover from an attack and your ability to prove to auditors or regulators that records were not altered after the fact. Whether you run a medical clinic, a law office, or a financial firm, knowing that your historical records cannot be quietly rewritten protects both your operations and your reputation."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "When a backup file is saved to WORM storage, the storage layer marks it as read-only for a fixed period. Anyone can read the file to check it or restore from it, but the storage system blocks all edits and deletions until the timer runs out."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Cedar Ridge Accounting, a fictional tax and bookkeeping firm that keeps client financial records for several years. During an external audit, an auditor asked how the firm knew that archived tax files from two years ago had not been altered by staff or an outside intruder."
          },
          {
            "type": "p",
            "text": "Because Cedar Ridge stored its backups on WORM-enabled cloud storage, the firm could point to the storage policy showing that files are locked when written and cannot be modified. The firm had clear, simple proof that its historical backups matched what was originally saved."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Do our backups land on WORM storage, or on standard storage that can be overwritten?",
                "lessonId": null
              },
              {
                "text": "Can an administrator or a provider employee turn off WORM protection early on already-written backups?",
                "lessonId": null
              },
              {
                "text": "Can you provide a configuration report showing which backup sets are covered by WORM rules and for how long?",
                "lessonId": null
              },
              {
                "text": "What happens to storage costs if we need to keep WORM-locked backups for a longer retention window?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today Digerati Experts reads WORM-style settings on storage. DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Immutability",
                "lessonId": "bc-m08-01"
              },
              {
                "text": "Object Lock (locking)",
                "lessonId": "bc-m08-03"
              },
              {
                "text": "Compliance-mode locking",
                "lessonId": "bc-m08-04"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What does \"WORM\" stand for?",
                "a": "Write once, read many—data can be written once and read many times, but not changed or erased until its retention period ends."
              },
              {
                "q": "Why does WORM storage matter for both ransomware defense and compliance?",
                "a": "It stops attackers from wiping or altering backups, and it helps show auditors that archived records have not been changed."
              },
              {
                "q": "A staff member realizes a backup job saved a large temporary folder by mistake and asks IT to delete that backup from WORM storage right away. What should happen?",
                "a": "The storage should refuse the deletion until the set WORM retention period expires."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m08-03",
    "kind": "lesson",
    "moduleId": "m08",
    "moduleTitle": "Ransomware Resilience & Immutability",
    "title": "Object Lock (locking)",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Object Lock is a feature in cloud object storage that makes each stored backup object immutable for a set retention period. It supports two modes: governance mode, where certain privileged users can adjust the lock, and compliance mode, where nobody can remove it early."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Object Lock is the most widely used lock behind immutable cloud backups today. Many cloud storage providers rely on it to protect backup data from deletion."
          },
          {
            "type": "p",
            "text": "For an executive, the key takeaway is that \"cloud backup\" alone does not mean \"safe from deletion.\" If Object Lock is not turned on at the storage bucket and used by the backup software, an attacker who reaches your cloud account can still empty the bucket. Choosing the right lock mode also balances safety against flexibility if you ever need to clean up old data."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Before backups are uploaded, the cloud storage bucket is created with Object Lock enabled. Each backup file is written with a retention date, and the storage provider enforces either governance rules or strict compliance rules until that date passes."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Bluebonnet Logistics, a fictional freight broker that moved its server backups to cloud object storage to cut costs. Six months later, a routine review revealed that the cloud bucket had been created without Object Lock turned on."
          },
          {
            "type": "p",
            "text": "Had an attacker gained access to the company's cloud keys, every backup in that bucket could have been deleted in seconds. Bluebonnet's leadership approved creating a new locked bucket with Object Lock enabled so future backups could not be wiped out by a single stolen key."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Is Object Lock enabled on the cloud storage buckets holding our backups?",
                "lessonId": null
              },
              {
                "text": "Are our backups locked in governance mode or compliance mode, and why did you choose that mode?",
                "lessonId": null
              },
              {
                "text": "Can you show a storage configuration report confirming Object Lock is active and showing the retention window?",
                "lessonId": null
              },
              {
                "text": "If we use our own cloud storage account, who holds the root permissions that could affect governance-mode locks?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today Digerati Experts reads Object Lock settings on storage. DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Immutability",
                "lessonId": "bc-m08-01"
              },
              {
                "text": "Compliance-mode locking",
                "lessonId": "bc-m08-04"
              },
              {
                "text": "Governance mode",
                "lessonId": "bc-m11-07"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What is Object Lock?",
                "a": "It is an cloud object storage feature that makes stored backup objects immutable for a set retention period."
              },
              {
                "q": "What is the difference between governance mode and compliance mode in Object Lock?",
                "a": "Governance mode allows specifically authorized users to override or shorten a lock, whereas compliance mode prevents anyone—including the account owner—from removing it early."
              },
              {
                "q": "You learn your company's backups are stored in cloud object storage, but Object Lock was never enabled on the bucket. What risk does that create?",
                "a": "An attacker or rogue administrator with access to the cloud account could delete all of the backups immediately."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m08-04",
    "kind": "lesson",
    "moduleId": "m08",
    "moduleTitle": "Ransomware Resilience & Immutability",
    "title": "Compliance-mode locking",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Compliance-mode locking—often compared to strict storage-level locking—is the strictest form of backup lock. Once a backup is written with a compliance-mode lock, not even the cloud account owner or the storage vendor can shorten or remove the retention period until it expires."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "In regulated industries, auditors and insurers want to know that nobody—not even a senior executive or a compromised root account—can quietly erase or backdate records. Compliance-mode locking gives them the strongest form of write-once assurance."
          },
          {
            "type": "p",
            "text": "It also carries a clear business trade-off that leaders need to understand up front. Because the lock cannot be broken early, you will pay to store that data for the entire retention window you set, even if you later decide you no longer need a server or a set of files. Setting the right retention length before turning on compliance mode prevents surprise storage bills."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "When a backup is saved under compliance-mode locking, the storage system seals the file's expiration date at the platform level. Any request to delete the file, shorten the timer, or close the storage account early is automatically rejected until the lock expires."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Summit Valley Financial, a fictional wealth-advisory firm that needed to satisfy strict record-keeping expectations from its industry examiner. The firm wanted proof that no employee, including its own IT administrator, could delete client communications or financial backups before seven years had passed."
          },
          {
            "type": "p",
            "text": "Management chose compliance-mode locking on a dedicated archive bucket for finalized quarterly backups. Meanwhile, they kept shorter retention windows on daily operational backups so they did not lock in unnecessary storage costs for years."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Which of our backup sets use compliance-mode locking versus governance mode?",
                "lessonId": null
              },
              {
                "text": "If we put a thirty-day or seven-year compliance lock on a backup, what happens to our bill if we cancel service or retire a server early?",
                "lessonId": null
              },
              {
                "text": "Can you show evidence from the storage platform confirming that compliance mode is active on our regulated archives?",
                "lessonId": null
              },
              {
                "text": "Does your team test retention settings before applying long compliance locks so we do not accidentally lock temporary data?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today Digerati Experts reads the lock mode on client storage. DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Object Lock (locking)",
                "lessonId": "bc-m08-03"
              },
              {
                "text": "WORM storage",
                "lessonId": "bc-m08-02"
              },
              {
                "text": "Governance mode",
                "lessonId": "bc-m11-07"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "Who can shorten or remove a compliance-mode lock before it expires?",
                "a": "Nobody—not even the account owner or an administrator."
              },
              {
                "q": "Why should leadership approve retention lengths carefully before enabling compliance-mode locking?",
                "a": "Because locked data cannot be deleted early, meaning you remain responsible for storing it until the lock period ends."
              },
              {
                "q": "An auditor asks how your company prevents an administrator with full cloud access from erasing archived records early. Which lock mode directly answers that concern?",
                "a": "Compliance-mode locking, because it blocks even the account owner from deleting or shortening the retention period."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m08-05",
    "kind": "lesson",
    "moduleId": "m08",
    "moduleTitle": "Ransomware Resilience & Immutability",
    "title": "Air gap",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "An air gap means keeping a backup copy isolated from your main office network and from your everyday logins and passwords. It can be a physical separation, such as offline media, or a logical separation where the backup lives in an isolated account that your daily network cannot reach."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Ransomware spreads across connected networks and uses stolen everyday credentials to encrypt everything it can touch. If attackers cannot reach a backup copy, they cannot encrypt or erase it."
          },
          {
            "type": "p",
            "text": "For a business owner, an air-gapped copy is your safety net when everything else goes wrong. Even if your office servers, your staff laptops, and your primary directory logins are all compromised at the same time, an isolated backup copy gives you a clean starting point to rebuild the business."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Backups are sent to a separate storage environment that uses its own distinct login credentials and does not accept direct connections from your office workstations. Because your everyday network cannot browse or manage that storage, malware on an employee's computer has no path to reach it."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Mesa Verde Manufacturing, a fictional parts fabricator with one main shop floor and an office network. When an employee opened a malicious attachment, ransomware spread across the office servers and reached the local backup appliance on the same network."
          },
          {
            "type": "p",
            "text": "Fortunately, Mesa Verde also kept an air-gapped cloud copy in a separate account that was not linked to the company's everyday directory logins. While the local appliance was wiped out, the isolated cloud copy stayed untouched and allowed the shop to rebuild its production schedules and accounting systems."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Where is our air-gapped backup copy stored, and how is it separated from our everyday office network?",
                "lessonId": null
              },
              {
                "text": "Does accessing the air-gapped copy require completely separate credentials from our Microsoft 365, Google Workspace, or office domain logins?",
                "lessonId": null
              },
              {
                "text": "Can you show a diagram or architecture summary proving our primary network cannot directly delete the air-gapped copy?",
                "lessonId": null
              },
              {
                "text": "How quickly can we pull data back from the air-gapped copy if our local backups are lost?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today Digerati Experts can label a backup copy as air-gapped and counts it in the readiness grade. DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Immutability",
                "lessonId": "bc-m08-01"
              },
              {
                "text": "Vaulting",
                "lessonId": "bc-m08-06"
              },
              {
                "text": "Credential separation",
                "lessonId": "bc-m09-03"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What is an air-gapped backup?",
                "a": "A backup copy isolated from your everyday network and everyday credentials so attackers on your main network cannot reach it."
              },
              {
                "q": "Why is a local backup appliance on the same network as your office servers not considered air-gapped?",
                "a": "Because if malware or an attacker compromises your office network, they can reach and encrypt or delete that local appliance."
              },
              {
                "q": "A provider says your backups are \"air-gapped,\" but your IT admin uses the exact same domain login to manage both office servers and the backup storage. What is the problem?",
                "a": "Without separate credentials, an attacker who steals that single domain login can still reach and compromise the backup storage."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m08-06",
    "kind": "lesson",
    "moduleId": "m08",
    "moduleTitle": "Ransomware Resilience & Immutability",
    "title": "Vaulting",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Vaulting means keeping your backup copies, encryption keys, and recovery credentials in a protected, separate vault away from your daily systems. Instead of leaving the keys to your backups on the same servers they protect, vaulting stores them behind strict access controls."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "A backup is only useful if you can unlock it and trust it when an emergency hits. If an attacker compromises your main office servers and finds the backup keys or storage passwords sitting nearby, they can either destroy your backups or lock you out of your own encryption keys."
          },
          {
            "type": "p",
            "text": "A vault keeps the keys to your recovery away from the systems an attacker will target first. For a founder or executive, vaulting lowers the risk that a single break-in turns into total data loss. It also makes sure recovery does not depend on one person's memory or a password saved in a spreadsheet."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Backup data is sent to a dedicated vault environment while the encryption keys and administrative credentials are stored in a separate, tightly controlled key vault. Access to the vault requires separate authentication and is logged every time someone opens or uses a key."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Redbud Architecture, a fictional design firm with thirty employees working on large building plans. An intruder broke into a staff workstation and found a shared IT document containing the password to the company's cloud storage account."
          },
          {
            "type": "p",
            "text": "Because Redbud's backups were vaulted separately and the encryption keys were stored in a protected key vault with separate access controls, the intruder could not unlock or erase the vaulted recovery copies. The firm's leadership was able to authorize a restore from the vault and keep client projects on track."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Where are our backup copies, encryption keys, and recovery credentials stored—are they separated from our main network?",
                "lessonId": null
              },
              {
                "text": "If our primary servers or directory accounts are compromised, can an attacker reach the backup vault?",
                "lessonId": null
              },
              {
                "text": "Who has permission to open the vault, and can you show an access log of recent vault activity?",
                "lessonId": null
              },
              {
                "text": "What happens if our main IT contact is unavailable during an emergency—how do authorized executives access the vault?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today Digerati Experts keeps vault references for backup keys and shows a vault view of storage. DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Air gap",
                "lessonId": "bc-m08-05"
              },
              {
                "text": "Key management (KMS)",
                "lessonId": "bc-m09-02"
              },
              {
                "text": "Credential separation",
                "lessonId": "bc-m09-03"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What does \"vaulting\" protect in a backup system?",
                "a": "It protects your backup copies, encryption keys, and recovery credentials in a separate, restricted location."
              },
              {
                "q": "Why should encryption keys never be stored on the same server that is being backed up?",
                "a": "Because if an attacker compromises that server, they could steal the keys and either decrypt or lock you out of your backups."
              },
              {
                "q": "Suppose a company's main IT administrator leaves unexpectedly, and backup passwords were saved on their work laptop. How does proper vaulting prevent a crisis?",
                "a": "Vaulting stores keys and credentials in a controlled, central vault with clear executive-approved access rather than on an individual's laptop."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m08-07",
    "kind": "lesson",
    "moduleId": "m08",
    "moduleTitle": "Ransomware Resilience & Immutability",
    "title": "Tamper-proof backups",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Tamper-proof backups are backup copies that both resist deletion or silent alteration and provide mathematical proof that they have not been changed since they were created. They combine write-once protection with integrity checks and alerts if anyone tries to alter retention rules."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "After a cyber incident, the hardest question for leadership is not just \"Do we have a backup?\"—it is \"Can we trust this backup?\" If a backup file was quietly corrupted by a failing drive or silently altered by an attacker, restoring it could waste days or damage critical business records."
          },
          {
            "type": "p",
            "text": "Proof of integrity is what lets you trust a restore. When your backups are tamper-proof, your team can verify that every file matches what was originally saved, and leadership gets immediate warning if anyone attempts to weaken backup protections."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "When a backup is created, the system generates a signed manifest—a digital fingerprint list of everything inside the backup—and stores the files with delete protection. Before a restore begins, the system checks the files against that manifest to confirm nothing was altered, while monitoring for any changes to backup policies."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Silver Creek Medical Supply, a fictional distributor that relies on an inventory and order-tracking database. After a suspicious outage, management needed to restore the database from the previous night's backup before resuming shipments."
          },
          {
            "type": "p",
            "text": "Because their system used tamper-proof verification, the recovery team checked the signed manifest before restoring and confirmed the backup had not been altered or corrupted. Leadership had confidence to reopen order processing without worrying about hidden data corruption."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "How do you prove that a backup copy has not been altered or corrupted since the day it was written?",
                "lessonId": null
              },
              {
                "text": "Do you use signed manifests or integrity checks before restoring data, and can you share a sample verification report?",
                "lessonId": null
              },
              {
                "text": "If someone tries to change a retention policy or turn off delete protection, who gets alerted and how fast?",
                "lessonId": null
              },
              {
                "text": "Are both our local and cloud backup copies protected against silent tampering?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Immutability",
                "lessonId": "bc-m08-01"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What two things do tamper-proof backups provide?",
                "a": "They resist deletion or silent change, and they prove that the backup data has not been altered since it was saved."
              },
              {
                "q": "Why is proof of integrity so important right after a security incident?",
                "a": "Because it lets you trust that the backup you are about to restore is intact and has not been corrupted or tampered with."
              },
              {
                "q": "If someone attempts to shorten a backup retention policy late at night, what should a tamper-proof system do?",
                "a": "It should block unauthorized changes to locked data and trigger an alert so the team can investigate immediately."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m08-08",
    "kind": "lesson",
    "moduleId": "m08",
    "moduleTitle": "Ransomware Resilience & Immutability",
    "title": "Hardening",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Hardening means reducing the attack surface of your backup system by closing unneeded access, tightening default settings, and strictly limiting who can view or change recovery controls. It removes unnecessary doors and windows so attackers have fewer ways to break in."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Backup systems are high-value targets because they hold a copy of every important file in your company. If a backup console is left wide open with weak passwords, extra unused services, or shared admin accounts, an attacker can turn your safety net into a liability."
          },
          {
            "type": "p",
            "text": "Hardening is what keeps your backup system yours. For a business owner, a hardened backup environment means fewer surprises, stronger protection against insider mistakes, and a much better posture when cyber insurers review your security controls."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Hardening starts by shipping features turned off until needed, keeping passwords and keys out of plain files, and limiting each user to only the permissions their job requires. Ongoing checks also scan for exposed secrets and close off network paths that the backup system does not need."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Pinehurst Legal, a fictional law firm with forty staff members. When the firm brought in a new provider to review its setup, the review found that the old backup server had remote management ports open to the internet and three former contractors still had active logins."
          },
          {
            "type": "p",
            "text": "By hardening the system—closing unnecessary network access, removing old accounts, and enforcing role-based permissions—the firm eliminated easy entry points before an attacker could exploit them."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "What steps do you take to harden backup servers and management consoles against unauthorized access?",
                "lessonId": null
              },
              {
                "text": "Are new features and network ports turned off by default unless our business specifically needs them?",
                "lessonId": null
              },
              {
                "text": "Can you provide a list of who currently has administrative access to our backups and confirm when it was last reviewed?",
                "lessonId": null
              },
              {
                "text": "How do you make sure backup keys and passwords are never stored in plain-text configuration files?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Credential separation",
                "lessonId": "bc-m09-03"
              },
              {
                "text": "Multi-factor authentication (MFA)",
                "lessonId": "bc-m09-04"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What is the main goal of hardening a backup system?",
                "a": "To reduce the attack surface by closing unneeded access, tightening settings, and limiting who can do what."
              },
              {
                "q": "Why is \"off by default\" a helpful rule for backup features?",
                "a": "Because unused features and open ports create extra paths for attackers; keeping them off until needed lowers risk."
              },
              {
                "q": "During a quarterly review, you notice five staff members have full admin access to the backup console even though only two manage backups. What should happen?",
                "a": "Access should be tightened using role-based controls so only the people who actually need admin rights keep them."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m08-09",
    "kind": "lesson",
    "moduleId": "m08",
    "moduleTitle": "Ransomware Resilience & Immutability",
    "title": "Cleanroom recovery",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Cleanroom recovery is an isolated recovery environment where a compromised computer or server is restored and inspected without touching your live office network. Think of it as a quarantine room where IT can safely examine and clean a patient before letting them back into the building."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "After a ransomware attack, rushing to restore a server straight onto your live office network can reinfect everything you just rebuilt. Attackers often leave hidden backdoors or dormant malware inside systems days or weeks before triggering encryption."
          },
          {
            "type": "p",
            "text": "Cleanroom recovery protects your business from a painful second outage. It gives your recovery team and incident responders a safe place to boot up a backup, check whether it is clean, and extract safe data without putting healthy machines at risk."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "The recovery team restores the backup image into a walled-off virtual environment with network connections to your live office turned off. Once the machine is inspected, cleaned, and verified in that isolated space, only confirmed-clean systems or files are brought back to production."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Northwind Precision, a fictional machine shop hit by ransomware on a Tuesday morning. Once the shop wiped its infected servers, management wanted Tuesday's early-morning backup restored right away so production could resume."
          },
          {
            "type": "p",
            "text": "Instead of plugging that backup straight into the live shop network, the recovery team booted it inside an isolated cleanroom. They discovered the attacker's hidden remote-access tool was already sitting in Tuesday's backup. Because the test stayed isolated, the live network stayed safe while the team stepped back to an earlier, clean backup."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "If one of our servers is compromised, do you have an isolated cleanroom environment to restore and inspect it safely?",
                "lessonId": null
              },
              {
                "text": "How do you guarantee—through network isolation—that a test restore cannot communicate with our live office systems? (Ask for their technical isolation method.)",
                "lessonId": null
              },
              {
                "text": "Can you show a recent boot-test report confirming our backups are tested with the live network disconnected?",
                "lessonId": null
              },
              {
                "text": "Who signs off that a system in the cleanroom is safe before it is connected back to production?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today Digerati Experts boots test machines with the network off or isolated. DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Clean-point selection",
                "lessonId": "bc-m08-10"
              },
              {
                "text": "Sandbox restores",
                "lessonId": "bc-m05-11"
              },
              {
                "text": "Forensics",
                "lessonId": "bc-m08-11"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What is cleanroom recovery?",
                "a": "An isolated recovery environment where a restored machine can be inspected without touching your live network."
              },
              {
                "q": "What is the biggest risk of restoring a recent backup directly onto your live office network after an attack?",
                "a": "If the backup already contains hidden malware or backdoors, restoring it live can reinfect the rest of your business."
              },
              {
                "q": "Your team needs to pull an urgent customer spreadsheet from a server that was backed up right before an attack. How should they handle that restore?",
                "a": "Restore the server into an isolated cleanroom with no connection to the live network, inspect it, and verify the data before moving anything to production."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m08-10",
    "kind": "lesson",
    "moduleId": "m08",
    "moduleTitle": "Ransomware Resilience & Immutability",
    "title": "Clean-point selection",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Clean-point selection is the process of finding and choosing the most recent backup restore point that is proven free of malware or attacker tampering. Rather than blindly picking the newest backup, it identifies the last known safe moment before the intruder got in."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "In many attacks, intruders quietly sit inside a network for days or weeks before launching ransomware. That means your newest backup from last night may already contain the attacker's tools."
          },
          {
            "type": "p",
            "text": "Choosing the right restore point is a critical business decision. Going back too far costs you extra days of lost work, while restoring a point that is too recent can bring the attacker right back into your office. Clean-point selection helps your team recover as much recent work as possible without reintroducing the threat."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "The recovery system lists available restore points, mounts them in a read-only state so nothing can spread, and runs security scans across each point. Each restore point is then marked as clean, suspect, or unknown so the recovery team knows which point is safe to use."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Valley Crest Distribution, a fictional regional food supplier whose billing server was encrypted on a Thursday afternoon. Management's first instinct was to restore from Wednesday night's backup so they would only lose half a day of invoices."
          },
          {
            "type": "p",
            "text": "When the response team reviewed the restore points, they found signs of suspicious activity starting Tuesday afternoon. By marking Wednesday's and Tuesday evening's points as suspect and selecting Monday night's clean restore point, the company avoided reinfection and rebuilt from a safe foundation."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "How do you determine which restore point is actually clean after a ransomware attack?",
                "lessonId": null
              },
              {
                "text": "Can you scan multiple restore points in a read-only state without risking our live network?",
                "lessonId": null
              },
              {
                "text": "Do you provide a report showing which restore points were checked and why a specific point was chosen?",
                "lessonId": null
              },
              {
                "text": "How much history do we keep so we can step back far enough if an attacker was inside our network for a couple of weeks?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Scanning restore points",
                "lessonId": "bc-m08-14"
              },
              {
                "text": "Quarantine",
                "lessonId": "bc-m08-15"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "Why isn't the newest backup always the best one to restore after a cyberattack?",
                "a": "Because the attacker may have entered the system earlier, meaning the newest backup could already contain malware or backdoors."
              },
              {
                "q": "What are the three statuses a restore point can be given during clean-point selection?",
                "a": "Clean, suspect, or unknown."
              },
              {
                "q": "A business loses access to its file server on Friday and has daily backups for the past thirty days. Why would the recovery team check several days of backups instead of immediately restoring Thursday's?",
                "a": "To find the most recent point that is free of compromise so they do not restore the attacker's foothold along with the files."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m08-11",
    "kind": "lesson",
    "moduleId": "m08",
    "moduleTitle": "Ransomware Resilience & Immutability",
    "title": "Forensics",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Forensics in a backup and recovery context means preserving and examining digital evidence from a compromised system to understand what happened, when it started, and what data was touched. It keeps an intact, untouched copy of the affected machine before anything is wiped or rebuilt."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "When a serious cyber incident hits, your cyber insurer, legal counsel, and regulators will all ask the same questions: How did the attacker get in? Did they steal customer data? Which systems were affected?"
          },
          {
            "type": "p",
            "text": "If your team wipes and rebuilds every compromised computer right away without saving evidence, those questions become impossible to answer. Evidence handled badly cannot be used in an insurance claim, legal defense, or regulatory review. Preserving a clean forensic copy lets your business recover quickly while still giving investigators what they need."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Before a compromised server or workstation is wiped, the system captures an image of it and generates a cryptographic hash—a unique digital fingerprint—to prove the copy has not changed. That preserved copy is stored separately for qualified investigators to examine without slowing down your business recovery."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Oakridge Healthcare Clinic, a fictional outpatient clinic whose billing workstation showed a ransom note one Monday morning. The clinic needed that workstation replaced quickly so front-desk staff could check in patients, but its cyber insurer required an investigation into whether patient records were accessed."
          },
          {
            "type": "p",
            "text": "Because an exact forensic image was preserved and hashed before the workstation was wiped, the clinic got back to work on a replacement computer while outside investigators analyzed the preserved copy and confirmed what had happened."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "If a computer or server is compromised, can you preserve a forensic copy before wiping and rebuilding it?",
                "lessonId": null
              },
              {
                "text": "Do you hash preserved evidence copies so investigators and insurers can verify the evidence was not altered?",
                "lessonId": null
              },
              {
                "text": "Can you share how long preserved forensic images are kept and where they are stored?",
                "lessonId": null
              },
              {
                "text": "How do you coordinate with our legal counsel or cyber insurance incident-response firm during an event?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Cleanroom recovery",
                "lessonId": "bc-m08-09"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "Why is forensic preservation important before wiping a compromised machine?",
                "a": "Insurers, lawyers, and regulators will ask what happened, and wiping a machine without saving evidence makes it impossible to prove what occurred."
              },
              {
                "q": "What role does hashing play in forensics?",
                "a": "A hash creates a unique digital fingerprint that proves the preserved evidence copy has not been altered since it was captured."
              },
              {
                "q": "Your office manager wants to format an infected laptop immediately so an employee can use it again today. Why should leadership pause to check on forensics first?",
                "a": "Formatting the laptop destroys evidence that your cyber insurer or legal counsel may need to determine whether sensitive data was exposed."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m08-12",
    "kind": "lesson",
    "moduleId": "m08",
    "moduleTitle": "Ransomware Resilience & Immutability",
    "title": "Detection",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Detection means noticing signs of a cyberattack as it happens, including inside your backup data. Instead of waiting until employees see a ransom note on their screens, detection watches backup activity and stored restore points for early warning signs."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "In a ransomware attack, every hour matters. If an attack starts overnight and nobody notices until staff arrive the next morning, far more files and servers can be encrypted."
          },
          {
            "type": "p",
            "text": "Early detection limits the damage and tells your recovery team which restore points to avoid. For a business owner, catching an attack early can shrink downtime from days to hours and prevent infected files from quietly overwriting your clean backup history."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Detection combines automated alerting on unusual backup patterns with checks on the backup data itself. When backup jobs suddenly behave abnormally or show signs of encryption, the system flags the event so technicians can investigate before bad data spreads."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Riverbend Engineering, a fictional civil-engineering firm with shared project folders. Late one evening, a compromised laptop began encrypting shared CAD drawings on the main file server."
          },
          {
            "type": "p",
            "text": "With backup-level detection, an unusual surge in file changes during the nightly backup window can raise an immediate alert. Instead of discovering a locked server at morning coffee, the response team knows exactly when the trouble started and which earlier backup point is still clean."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Do your backup systems actively watch for signs of ransomware or attack activity, or do they only report whether a job succeeded or failed?",
                "lessonId": null
              },
              {
                "text": "What happens when suspicious activity is detected—do we get automated alerting with business-hours triage, or is around-the-clock coverage available as a named paid add-on?",
                "lessonId": null
              },
              {
                "text": "Can you show a sample alert or report illustrating how your team flags a suspicious backup?",
                "lessonId": null
              },
              {
                "text": "How does detection help identify which restore point to use if an incident occurs?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Anomaly detection",
                "lessonId": "bc-m08-13"
              },
              {
                "text": "Scanning restore points",
                "lessonId": "bc-m08-14"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What is the goal of detection in a backup system?",
                "a": "To notice signs of an attack as it happens—including inside backup data—so damage is limited and bad restore points are flagged."
              },
              {
                "q": "Why is a \"backup succeeded\" message not enough on its own to prove everything is fine?",
                "a": "A backup job can finish successfully even if it just backed up newly encrypted files; detection looks at what changed, not just whether the job ran."
              },
              {
                "q": "How does early detection help your recovery team after an incident?",
                "a": "It limits how far the attack spreads and points the team toward the last clean restore point before the trouble began."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m08-13",
    "kind": "lesson",
    "moduleId": "m08",
    "moduleTitle": "Ransomware Resilience & Immutability",
    "title": "Anomaly detection",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Anomaly detection is a method of spotting unusual patterns in backup jobs—such as a sudden spike in the number of changed files or a sharp shift in how random the data looks—that suggest ransomware is encrypting files."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "On a normal workday, a predictable share of your company's files are created or edited. When ransomware strikes, it often scrambles thousands of files in minutes, creating a massive overnight jump in backup changes."
          },
          {
            "type": "p",
            "text": "A sudden spike in changed files overnight is often the very first sign of an attack. Spotting that anomaly early gives your business a head start on isolating affected systems, protecting healthy computers, and marking suspect restore points before anyone tries to use them."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Each time a backup job runs, the system compares the job's change rate and data randomness—known as entropy—against that job's normal baseline. When a job suddenly changes far more files than usual or shows high randomness typical of encrypted data, it raises an anomaly alert."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Prairie Wind Realty, a fictional property-management company whose office server normally changes a few dozen lease documents each day. One Wednesday night, the nightly backup recorded thousands of modified files with unrecognizable file extensions."
          },
          {
            "type": "p",
            "text": "Anomaly detection flagged the sudden jump in change rate and data randomness right away. Rather than letting that backup blend in with normal history, the system alerted the support team so they could isolate the server and protect the previous night's clean copy."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Do your backup jobs track normal daily change rates and flag sudden spikes in modified files or data randomness?",
                "lessonId": null
              },
              {
                "text": "How do you handle false alarms—for example, when our team intentionally reorganizes a large folder or runs a big software update?",
                "lessonId": null
              },
              {
                "text": "Can you show an example of an anomaly report or alert log from your monitoring system?",
                "lessonId": null
              },
              {
                "text": "When an anomaly is flagged, does the system automatically hold the suspect restore point for review?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Detection",
                "lessonId": "bc-m08-12"
              },
              {
                "text": "Quarantine",
                "lessonId": "bc-m08-15"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What kinds of unusual patterns does anomaly detection look for in a backup?",
                "a": "Sudden spikes in the number of changed files and sharp increases in data randomness (entropy) that look like encryption."
              },
              {
                "q": "Why is an overnight spike in changed files often an early warning sign of ransomware?",
                "a": "Because ransomware scrambles large numbers of files quickly, causing far more changes than a normal business day."
              },
              {
                "q": "Suppose your company intentionally migrates thousands of archived PDFs into a new folder, triggering an anomaly alert. Why is that still a useful system behavior?",
                "a": "It shows the system is actively watching for sudden mass changes; the team can verify it was a planned move and clear the alert."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m08-14",
    "kind": "lesson",
    "moduleId": "m08",
    "moduleTitle": "Ransomware Resilience & Immutability",
    "title": "Scanning restore points",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Scanning restore points means checking saved backup data with security scanners for malware, ransomware, or suspicious tools before you restore that data to your business systems."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Restoring malware from a backup defeats the entire purpose of having a backup. If an attacker planted a malicious file on Tuesday and your backup ran Tuesday night, that backup is carrying the threat inside it."
          },
          {
            "type": "p",
            "text": "For a business owner, scanning restore points before a recovery means you do not have to guess whether a backup is safe. It reduces the chance of going through a full rebuild only to watch the same malware trigger all over again an hour later."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Before data is returned to production, the backup platform mounts the restore point in an isolated, read-only state and runs malware scanners across its files. If the scan finds a threat, that restore point is flagged so the recovery team can inspect an earlier point instead."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Harborlight Insurance, a fictional independent insurance agency recovering from a phishing incident. The agency needed to restore its shared claims folder from earlier in the week."
          },
          {
            "type": "p",
            "text": "Before moving any files back to the main server, the recovery team scanned the restore points from the previous three days. The scan caught a dormant malicious script inside Tuesday's backup, allowing the team to skip Tuesday and restore safely from Monday's clean point."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Can you scan our backup restore points for malware before restoring them to our live network?",
                "lessonId": null
              },
              {
                "text": "Are restore points mounted in an isolated, read-only state during scanning so malware cannot execute or spread?",
                "lessonId": null
              },
              {
                "text": "Can you provide a scan report showing which restore points were checked and whether any threats were found?",
                "lessonId": null
              },
              {
                "text": "How long does a restore-point scan typically add to our recovery timeline?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Clean-point selection",
                "lessonId": "bc-m08-10"
              },
              {
                "text": "Quarantine",
                "lessonId": "bc-m08-15"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "Why should restore points be scanned before a major recovery?",
                "a": "To make sure you do not restore malware or attacker tools back onto your live systems."
              },
              {
                "q": "What happens if a scan finds malware inside yesterday's restore point?",
                "a": "That point is flagged as unsafe, and the team moves back to inspect and scan earlier restore points until a clean one is found."
              },
              {
                "q": "A team skips scanning a backup because they are in a hurry to get email and file shares back online. What risk are they taking?",
                "a": "They risk restoring the same malware that caused the outage, forcing a second shutdown and rebuild."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m08-15",
    "kind": "lesson",
    "moduleId": "m08",
    "moduleTitle": "Ransomware Resilience & Immutability",
    "title": "Quarantine",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Quarantine in a backup system means holding a suspect restore point out of normal use until it has been inspected and cleared. While a restore point is quarantined, no one can accidentally restore from it onto live business systems."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "During a stressful outage, people want systems back online fast. Without a quarantine hold, a well-meaning technician or staff member might grab the most recent restore point in a hurry—even if that point was just flagged for suspicious activity or malware."
          },
          {
            "type": "p",
            "text": "Quarantine prevents a rushed restore from reinfecting the business. It puts a clear safety barrier around questionable backups while still keeping them available for forensic review or careful inspection in an isolated cleanroom."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "When anomaly detection or a restore-point scan flags a backup as suspect, the system marks that point as quarantined and blocks standard restores from it. Only after an authorized responder reviews the point and clears it—or extracts verified clean files in a cleanroom—is it released or retired."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Canyon View Clinics, a fictional physical-therapy group with three locations. One morning, an automated scan flagged the overnight backup of the scheduling server as suspect due to unusual file changes."
          },
          {
            "type": "p",
            "text": "Because the system placed that overnight point in quarantine, the on-duty support technician could not accidentally restore it to the live server. Instead, the team restored from the prior clean point, kept patients on schedule, and later inspected the quarantined point safely to see what had triggered the alert."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "If a restore point is flagged by anomaly detection or a malware scan, is it automatically placed in quarantine so it cannot be restored by mistake?",
                "lessonId": null
              },
              {
                "text": "Who has authority to release a restore point from quarantine, and is every release logged?",
                "lessonId": null
              },
              {
                "text": "Can you show a report or log demonstrating how quarantined restore points are tracked and reviewed?",
                "lessonId": null
              },
              {
                "text": "Does quarantining a suspect restore point affect our ability to restore from earlier, clean points?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Clean-point selection",
                "lessonId": "bc-m08-10"
              },
              {
                "text": "Scanning restore points",
                "lessonId": "bc-m08-14"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What does quarantine do to a suspect restore point?",
                "a": "It holds the restore point out of normal use so no one can accidentally restore it onto live systems until it is inspected and cleared."
              },
              {
                "q": "How does quarantine help during a high-pressure outage?",
                "a": "It stops a rushed restore from bringing malware or corrupted files back into the business."
              },
              {
                "q": "If Tuesday's backup is placed in quarantine, can your team still restore from Monday's clean backup?",
                "a": "Yes. Quarantine only holds the suspect point; earlier clean points remain available for recovery."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m09-overview",
    "kind": "overview",
    "moduleId": "m09",
    "moduleTitle": "Security & Access",
    "title": "Security and Access overview",
    "minutes": 5,
    "status": "available",
    "sourceStatus": "overview",
    "sections": [
      {
        "heading": "Cover",
        "blocks": [
          {
            "type": "p",
            "text": "**Security and Access**"
          },
          {
            "type": "p",
            "text": "After reading this module, you will be able to decide how your backup keys are protected, who is allowed to touch your recovery controls, and what access boundaries your provider must prove before an attacker tests them."
          }
        ]
      },
      {
        "heading": "The business question",
        "blocks": [
          {
            "type": "p",
            "text": "If an attacker steals an employee's password or takes over an office server today, can they also unlock, alter, or delete your company's backups?"
          }
        ]
      },
      {
        "heading": "Five terms to know",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Encryption (including end-to-end) — Scrambling backup data in transit and at rest so stolen files remain unreadable.",
                "lessonId": "bc-m09-01"
              },
              {
                "text": "Key management (KMS) — Creating, storing, rotating, and retiring encryption keys safely away from the backup files.",
                "lessonId": "bc-m09-02"
              },
              {
                "text": "Credential separation — Keeping backup admin logins separate from everyday network accounts.",
                "lessonId": "bc-m09-03"
              },
              {
                "text": "Multi-factor authentication (MFA) — Requiring a password plus a second device check before anyone can sign in.",
                "lessonId": "bc-m09-04"
              },
              {
                "text": "Role-based access control (RBAC) — Limiting each person to only the backup permissions their role requires.",
                "lessonId": "bc-m09-06"
              }
            ]
          }
        ]
      },
      {
        "heading": "What good looks like",
        "blocks": [
          {
            "type": "p",
            "text": "A well-secured backup setup encrypts every copy in transit and at rest, stores keys in a separate vault with clear rotation rules, and isolates backup admin accounts from everyday domain logins. Mandatory MFA and SSO protect console access, RBAC keeps destructive controls restricted to owners, and complete logs record every job and sign-in."
          }
        ]
      },
      {
        "heading": "What goes wrong",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "**The single-password wipeout:** Summit Valley Logistics used the same admin login for daily servers and backups; when phishing struck, attackers locked the network and went straight for the backup console.",
                "lessonId": null
              },
              {
                "text": "**The missing key:** Redstone Engineering's former IT lead kept the backup passphrase in a personal notebook, nearly locking the firm out of three years of project drawings.",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "Ask your provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Are our backups encrypted in transit and at rest, and where are the decryption keys stored?",
                "lessonId": null
              },
              {
                "text": "Are backup admin accounts completely separate from our everyday network and cloud admin logins?",
                "lessonId": null
              },
              {
                "text": "Is MFA mandatory for every account that can view, change, or restore our backups?",
                "lessonId": null
              },
              {
                "text": "Who holds owner or delete permissions, and can you show us a current role-assignment list?",
                "lessonId": null
              },
              {
                "text": "Can you export job history and access logs showing who signed in and what changed?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "Where DE is today",
        "blocks": [
          {
            "type": "status",
            "items": [
              {
                "title": "Encryption (including end-to-end)",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Key management (KMS)",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Credential separation",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Multi-factor authentication (MFA)",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Single sign-on (SSO)",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Role-based access control (RBAC)",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Logging",
                "status": "available",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "Your next step",
        "blocks": [
          {
            "type": "p",
            "text": "Ask your provider for a current list of everyone who can access your backup console and confirm that MFA, encryption, and separate admin credentials are active. To review your backup security controls with Digerati Experts, call PHONE."
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m09-01",
    "kind": "lesson",
    "moduleId": "m09",
    "moduleTitle": "Security & Access",
    "title": "Encryption (including end-to-end)",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Encryption scrambles your backup data into unreadable code so that only people who hold the matching decryption key can read it. This protection applies both while data travels over a network (in transit) and while it sits on storage drives (at rest). End-to-end encryption takes this one step further: only your business holds the key, so even the storage provider cannot open your files."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "A stolen backup is a data breach unless it is encrypted. Backups hold your most sensitive records in one place—customer details, payroll, contracts, and intellectual property. If a drive is lost, a cloud account is compromised, or an unauthorized person copies a backup file, strong encryption turns that stolen data into useless noise. It also helps satisfy cyber insurance requirements and protects your reputation with clients who trust you with their information."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "When a backup runs, software scrambles each file before it leaves your office and sends it through an encrypted connection to storage, where it stays scrambled on disk. With end-to-end encryption, the key needed to unscramble those files stays under your control rather than sitting with the storage vendor. Only an authorized restore that presents the right key can turn the scrambled data back into usable files."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Cedar Creek Dental Group, a fictional family dental practice with two offices. A thief broke into a back closet at their branch location and stole an external backup drive containing patient intake forms and billing records. Because the practice used full encryption and kept the decryption key separate from the drive, the thief could not read a single patient file. Cedar Creek restored their data from cloud storage, notified their counsel, and avoided a devastating privacy incident."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Are our backups encrypted both while moving over the internet and while sitting in storage?",
                "lessonId": null
              },
              {
                "text": "Who holds the decryption keys—our company, you as our provider, or the storage vendor?",
                "lessonId": null
              },
              {
                "text": "Can you show us a configuration report or audit record confirming encryption is active on every backup job?",
                "lessonId": null
              },
              {
                "text": "What happens if a backup drive or cloud bucket is copied without authorization—can anyone read the files?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE records the encryption setting and a vault reference for the key for each client plan. DE delivers backup and encryption through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Key management (KMS)",
                "lessonId": "bc-m09-02"
              },
              {
                "text": "Vaulting",
                "lessonId": "bc-m08-06"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What is the difference between encryption in transit and encryption at rest?",
                "a": "Encryption in transit protects data while it travels over a network, while encryption at rest protects data while it sits on a drive or in cloud storage."
              },
              {
                "q": "What does end-to-end encryption add?",
                "a": "Only your organization holds the decryption key, so the storage provider cannot read your backed-up files."
              },
              {
                "q": "A contractor accidentally leaves a backup hard drive in a rental car. If the backup was properly encrypted and the key was not on the drive, what is the risk to your data?",
                "a": "Without the decryption key, the files on the drive remain unreadable, preventing unauthorized exposure of your business records."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m09-02",
    "kind": "lesson",
    "moduleId": "m09",
    "moduleTitle": "Security & Access",
    "title": "Key management (KMS)",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Key management—often called KMS, short for Key Management Service—is the practice of creating, storing, rotating, and retiring the digital keys that lock and unlock your encrypted backups. Think of encryption as a strong vault door and key management as the system that decides who holds the keys, where spares are kept, and when old keys are replaced."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Lose the key and the backup is gone; leak the key and the encryption is pointless. Many business owners focus on whether backups are encrypted and forget to ask where the key lives. If a key is stored right next to the backup, an attacker who reaches the storage can unlock everything. On the other hand, if a key is saved only on one server that crashes or in one departing employee's head, your backups become permanently unreadable right when you need to recover."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "A key management system generates unique cryptographic keys and stores them in a protected vault separated from the backup files themselves. On a regular schedule or after a staff change, old keys are retired and new ones are issued without breaking your ability to read older backups. Access to retrieve a key is restricted and logged so you can see who unlocked a backup and when."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Imagine Redstone Engineering, a fictional civil-design firm. Their former IT manager saved the backup encryption passphrase in a personal notebook and left the company on bad terms. Months later, a server failed and Redstone needed to restore three years of project drawings. Because they had moved to a formal key management process with documented vault references before the transition, leadership still had verified access to the active key and recovered their drawings without paying a ransom or losing client work."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Where are our backup encryption keys stored, and are they kept separate from the backup storage itself?",
                "lessonId": null
              },
              {
                "text": "How are keys rotated over time or when an administrator leaves our company or yours?",
                "lessonId": null
              },
              {
                "text": "If our primary office or main server is destroyed, how do we still access the keys needed to restore our data?",
                "lessonId": null
              },
              {
                "text": "Can you provide a log showing who has accessed or used our encryption keys?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE keeps vault references for each client's keys. DE delivers backup and key handling through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Encryption (including end-to-end)",
                "lessonId": "bc-m09-01"
              },
              {
                "text": "Vaulting",
                "lessonId": "bc-m08-06"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "Why is storing an encryption key on the same server as the backup a bad idea?",
                "a": "If that server is stolen, destroyed, or compromised by an attacker, the key is either lost with the server or handed straight to the attacker."
              },
              {
                "q": "What are the two main risks that good key management prevents?",
                "a": "Losing the key (which makes backups permanently unreadable) and leaking the key (which makes encryption useless)."
              },
              {
                "q": "An executive asks what happens to your backups if the person who set up encryption leaves the company. What should the answer be?",
                "a": "Keys should be stored in a managed, shared vault with clear access controls and rotation rules, never in one person's memory or personal notes."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m09-03",
    "kind": "lesson",
    "moduleId": "m09",
    "moduleTitle": "Security & Access",
    "title": "Credential separation",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Credential separation means keeping the usernames, passwords, and access keys used to manage your backups completely separate from the everyday accounts used to run your office network, email, and servers. Even if an administrator has full rights over daily operations, they cannot use that same login to change or delete backups."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "If one stolen password opens both production systems and backups, one attacker can delete both. Modern ransomware attacks rarely stop at encrypting your live computers; they hunt for your backup console using the same domain administrator password they just stole. When backup credentials are separate, an attacker who takes over your office network still hits a locked wall before reaching your recovery copies. That single boundary often decides whether a business recovers in hours or closes its doors."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Backup administration uses its own dedicated identity and storage keys that do not exist inside your everyday directory. Signing in to manage backups requires a separate login that is never cached on daily workstations or shared with normal server administration. Storage targets use independent keys so that even a compromised office server cannot send a delete command to your offsite vault."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Summit Valley Logistics, a fictional regional freight broker. An employee clicked a phishing email, and attackers worked their way up to an everyday administrator account on the company's main network. The attackers locked the dispatch servers and immediately tried to wipe the cloud backups using the same administrator credentials. Because Summit Valley's provider enforced strict credential separation, the backup console rejected the domain login, leaving the offsite recovery points untouched so the company could rebuild safely."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Are the accounts that manage our backups completely separate from our everyday company network and Microsoft 365 or Google Workspace admin accounts?",
                "lessonId": null
              },
              {
                "text": "Can a domain administrator on our live network delete or alter our offsite backups?",
                "lessonId": null
              },
              {
                "text": "Where are storage access keys stored, and are they kept off our everyday servers?",
                "lessonId": null
              },
              {
                "text": "Can you show us documentation or an access list confirming that backup admin identities are isolated from production?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Air gap",
                "lessonId": "bc-m08-05"
              },
              {
                "text": "Multi-factor authentication (MFA)",
                "lessonId": "bc-m09-04"
              },
              {
                "text": "Role-based access control (RBAC)",
                "lessonId": "bc-m09-06"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What is the main goal of credential separation?",
                "a": "To ensure that everyday network or domain accounts cannot be used to access, alter, or delete backup systems."
              },
              {
                "q": "Why do attackers target backup consoles right after compromising a company network?",
                "a": "If they can delete your backups, you lose your main way to recover without paying a ransom."
              },
              {
                "q": "Your internal IT lead says it is convenient to use the same admin login for servers and backups. Why should you push back?",
                "a": "Convenience for an admin also means convenience for an attacker; one stolen password would compromise both live systems and your recovery safety net."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m09-04",
    "kind": "lesson",
    "moduleId": "m09",
    "moduleTitle": "Security & Access",
    "title": "Multi-factor authentication (MFA)",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Multi-factor authentication, or MFA, requires anyone signing in to prove their identity in at least two ways: something they know (like a password) plus something they have (like an authenticator app or hardware security key on their phone or desk). Even if someone guesses or steals a password, they cannot get in without that second proof."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "MFA blocks most credential-theft attacks, including attacks aimed at your backup console. Passwords leak constantly through phishing emails, reused logins, and third-party breaches. Because your backup console holds the keys to your company's recovery, leaving it behind a password alone is an open invitation to disaster. Cyber insurance underwriters also treat MFA on administrative and backup portals as a baseline requirement—without it, claims can be denied or policies refused."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "When a user enters their username and password, the sign-in screen pauses and asks for a second verification, such as a one-time code from an authenticator app or a tap on a physical security key. Stronger forms of MFA resist phishing by tying the approval to the exact website address being opened. Some systems also ask for a fresh MFA check right before sensitive actions, such as deleting a backup or changing retention rules."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Picture Meadowbrook Staffing, a fictional recruiting agency. A senior manager's password was exposed in an unrelated vendor breach, and an automated attacker tried to log into their cloud services and backup portal late at night. Because MFA was required on every administrative account, the login stopped at the second-factor prompt, alerted the team, and never reached the backup console. Meadowbrook rotated the password the next morning with zero data loss."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Is MFA mandatory—not optional—for every account that can view, change, or restore our backups?",
                "lessonId": null
              },
              {
                "text": "What types of MFA do you support, and do you use phishing-resistant methods like authenticator apps or hardware keys rather than text messages?",
                "lessonId": null
              },
              {
                "text": "Does your system require an extra confirmation step before destructive actions like deleting backups or shortening retention?",
                "lessonId": null
              },
              {
                "text": "Can you provide a report or screenshot showing MFA is enforced for all users with access to our backup environment?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Single sign-on (SSO)",
                "lessonId": "bc-m09-05"
              },
              {
                "text": "Credential separation",
                "lessonId": "bc-m09-03"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What are the two elements combined in basic MFA?",
                "a": "Something you know (such as a password) and something you have (such as an authenticator app or hardware key)."
              },
              {
                "q": "Why is MFA especially important on a backup console?",
                "a": "Anyone who gains access to the backup console could steal sensitive data or destroy your recovery copies."
              },
              {
                "q": "A provider says MFA is \"available\" for your backup portal. What follow-up question should you ask?",
                "a": "Ask whether MFA is mandatory for every single admin and user account, and whether phishing-resistant methods are used."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m09-05",
    "kind": "lesson",
    "moduleId": "m09",
    "moduleTitle": "Security & Access",
    "title": "Single sign-on (SSO)",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Single sign-on, or SSO, lets an authorized person sign in once through a central identity provider and gain access to multiple approved tools without keeping separate passwords for each one. All login rules—like password strength, multi-factor authentication, and session timeouts—are controlled in one central place."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "SSO means one account to protect and one switch to turn off when someone leaves. Without SSO, staff accumulate separate logins for email, file storage, ticketing, and backup dashboards. When an employee or contractor leaves, it is easy to miss one of those standalone accounts, leaving an open door into sensitive systems. Centralizing sign-in reduces password fatigue, strengthens security checks, and gives leadership a clean offboarding switch."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "When you open a connected application, it asks your central identity system—such as Entra ID or a dedicated identity service—to confirm who you are. Once you pass that central check, the identity system sends a verified token back to the application so you do not have to type another password. If an administrator disables your central account, access to every connected tool stops at the same time."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Imagine Copperleaf Architecture, a fictional design studio. When a project coordinator left the firm, the office manager deactivated their main email account and assumed everything was closed. Weeks later, the firm discovered the former employee still had an active standalone login on an older cloud portal. By moving to SSO with a central identity provider, Copperleaf made sure that future departures immediately cut off access across all connected tools with a single action."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Does your backup and recovery portal support SSO through a central identity provider?",
                "lessonId": null
              },
              {
                "text": "When a staff member leaves our company or yours, how quickly does disabling their central account block access to backup tools?",
                "lessonId": null
              },
              {
                "text": "How do you balance SSO convenience with credential separation so that an everyday user breach cannot reach backup admin controls?",
                "lessonId": null
              },
              {
                "text": "Can you show us a sign-in log or offboarding test demonstrating that revoking a central account immediately blocks portal access?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Multi-factor authentication (MFA)",
                "lessonId": "bc-m09-04"
              },
              {
                "text": "Role-based access control (RBAC)",
                "lessonId": "bc-m09-06"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What is the main business benefit of single sign-on (SSO) during employee offboarding?",
                "a": "Disabling one central account immediately cuts off access to all connected tools instead of relying on someone to remember every separate login."
              },
              {
                "q": "Why does SSO improve security compared to having separate passwords for every tool?",
                "a": "It lets you enforce strong rules like MFA and session timeouts in one place and reduces the temptation for staff to reuse weak passwords."
              },
              {
                "q": "Should everyday company SSO automatically grant everyone backup administrator rights?",
                "a": "No; SSO should still be paired with strict role-based access and credential separation so only authorized backup admins can manage or delete backups."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m09-06",
    "kind": "lesson",
    "moduleId": "m09",
    "moduleTitle": "Security & Access",
    "title": "Role-based access control (RBAC)",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Role-based access control, or RBAC, is a security rule that gives each person only the permissions their specific job requires—and nothing more. Instead of handing everyone full administrator rights, people are placed into defined roles such as viewer, operator, or owner, each with clear boundaries on what they can see and change."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "RBAC stops a junior mistake or a stolen junior account from reaching the controls that matter. If a help-desk technician only needs to check whether last night's backup finished, they have no reason to hold the power to delete backup vaults or change retention policies. Limiting permissions protects you from both honest human error and targeted attacks where an intruder compromises a lower-level account and tries to cause maximum damage."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "The system defines a set of named roles, each tied to specific allowed actions—for example, viewing job status, starting a file restore, or approving storage changes. Every user account is assigned to the lowest role needed for their daily work, while high-risk actions are reserved for owners or senior approvers. Permissions are reviewed regularly so staff who change jobs do not keep old privileges."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Arroyo Canyon Medical Supply, a fictional healthcare distributor. A newly hired junior support specialist meant to clear an old test job in their backup dashboard, but because everyone on the team had full administrator rights, the specialist accidentally removed an active server policy. No data was lost only because an offsite copy still existed, but the close call prompted leadership to adopt strict RBAC so junior staff could monitor jobs without being able to delete plans or storage."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "What distinct user roles exist in your backup platform, and who holds full owner or delete permissions?",
                "lessonId": null
              },
              {
                "text": "Can junior technicians or support staff monitor backup health without having permission to delete backups or alter retention?",
                "lessonId": null
              },
              {
                "text": "Who approves high-risk actions such as deleting storage, changing retention, or triggering live failovers?",
                "lessonId": null
              },
              {
                "text": "Can you show us a current role-assignment list for everyone who has access to our backup environment?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Credential separation",
                "lessonId": "bc-m09-03"
              },
              {
                "text": "Auditing",
                "lessonId": "bc-m11-08"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What is the core principle behind role-based access control (RBAC)?",
                "a": "Giving each person only the minimum permissions their role actually requires to do their job."
              },
              {
                "q": "Why shouldn't a technician who only checks daily backup status have permission to delete backup storage?",
                "a": "If their account is compromised or they make a mistake, they could destroy critical recovery copies."
              },
              {
                "q": "What is a good piece of evidence to request from a provider to verify RBAC is working?",
                "a": "A current user and role-assignment list showing who has owner, operator, and view-only access to your environment."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m09-07",
    "kind": "lesson",
    "moduleId": "m09",
    "moduleTitle": "Security & Access",
    "title": "Logging",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Logging is the automatic recording of what systems and people do—every backup job that starts, succeeds, or fails, every restore attempt, and every login or setting change. Each entry includes a timestamp and details about what happened, creating a chronological diary of your backup environment."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Logs are how you reconstruct events and prove what happened. When something goes wrong—a missed backup, an unexpected restore, or a suspicious login—you cannot rely on guesswork or memory. Clear logs tell you when an issue started, which systems were affected, and what actions were taken. Insurers, regulators, and legal counsel also rely on logs after an incident to verify that backups were running properly and that your team responded appropriately."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "As backup software and management consoles operate, they write structured event records to a central log store. Job logs track routine backups and restores, while access logs track who signed in and what changes they made. Keeping those logs protected and retained for an appropriate period ensures they remain available even if a local server is rebuilt or replaced."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Picture Bluebird Manufacturing, a fictional precision-parts maker. One Monday morning, an executive noticed a shared engineering folder was missing files from the previous week. Instead of guessing whether the backup had failed or someone had deleted the folder, the team checked the backup and access logs. The logs showed that backups had completed cleanly every night and pinpointed the exact time an automated cleanup script on a workstation had moved the files, allowing a quick, confident restore."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "What events are logged in your backup system—both automated job results and human actions like logins, restores, and policy changes?",
                "lessonId": null
              },
              {
                "text": "How long are backup and access logs retained, and where are they stored so they cannot be wiped during an incident?",
                "lessonId": null
              },
              {
                "text": "Are logs monitored with automated alerting and business-hours triage when failures or unusual activity appear?",
                "lessonId": null
              },
              {
                "text": "Can you export or show us a sample job history and activity log for our account?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup and job logging through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Auditing",
                "lessonId": "bc-m11-08"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What is the difference between a job log and an access log?",
                "a": "A job log records automated backup and restore runs, while an access log records human actions such as logins and configuration changes."
              },
              {
                "q": "Why do insurers and auditors care about backup logs?",
                "a": "Logs provide objective, timestamped proof of whether backups ran consistently and how the team responded to issues."
              },
              {
                "q": "If a server fails and has to be rebuilt from scratch, why should logs be stored centrally rather than only on that server?",
                "a": "If logs live only on the failed server, you lose the record of what happened right when you need it most."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m11-overview",
    "kind": "overview",
    "moduleId": "m11",
    "moduleTitle": "Compliance & Governance",
    "title": "Compliance and Governance overview",
    "minutes": 5,
    "status": "available",
    "sourceStatus": "overview",
    "sections": [
      {
        "heading": "Cover",
        "blocks": [
          {
            "type": "p",
            "text": "**Compliance and Governance**"
          },
          {
            "type": "p",
            "text": "After reading this module, you will be able to set clear retention and data-residency boundaries, know when to apply legal holds, and demand the audit trails and evidence reports your insurers and auditors expect."
          }
        ]
      },
      {
        "heading": "The business question",
        "blocks": [
          {
            "type": "p",
            "text": "If a regulator, cyber insurer, or opposing attorney asks you tomorrow to prove where your backups live, how long they are kept, and who touched them, can you hand over clear evidence—or only a guess?"
          }
        ]
      },
      {
        "heading": "Five terms to know",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Retention — How long backups are kept per rule before they expire.",
                "lessonId": "bc-m11-01"
              },
              {
                "text": "Data residency — Pinning backup copies to an approved country or geographic region.",
                "lessonId": "bc-m11-02"
              },
              {
                "text": "Compliance — Meeting applicable legal and industry rules with verifiable proof.",
                "lessonId": "bc-m11-04"
              },
              {
                "text": "Legal hold — Freezing specific data so it cannot be deleted during a dispute.",
                "lessonId": "bc-m11-06"
              },
              {
                "text": "Auditing — Keeping a tamper-evident record of who performed every sensitive action.",
                "lessonId": "bc-m11-08"
              }
            ]
          }
        ]
      },
      {
        "heading": "What good looks like",
        "blocks": [
          {
            "type": "p",
            "text": "A well-governed backup program aligns retention with legal and business needs, pins storage to approved regions, and freezes disputed records with legal holds. Owner approvals guard storage changes, tamper-evident audit trails record every live action, and printable reports turn daily protection into clear evidence. Digerati Experts does not certify any client; always check with your own counsel or auditor."
          }
        ]
      },
      {
        "heading": "What goes wrong",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "**The accidental border crossing:** Northstar Health Analytics nearly lost a hospital bid until they proved their backups stayed inside approved domestic regions.",
                "lessonId": null
              },
              {
                "text": "**The deleted dispute record:** Canyon Rim Construction faced a subcontractor lawsuit right as project snapshots neared expiration, showing why legal holds matter.",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "Ask your provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "How are retention periods set per system, and can you show us a plan summary?",
                "lessonId": null
              },
              {
                "text": "In which exact countries or regions are our primary and replica backups stored?",
                "lessonId": null
              },
              {
                "text": "Can we place a legal hold that overrides automated pruning during a dispute?",
                "lessonId": null
              },
              {
                "text": "Does your platform require owner approval before storage targets or lock modes change?",
                "lessonId": null
              },
              {
                "text": "Can you export a tamper-evident audit trail and a printable drill evidence report?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "Where DE is today",
        "blocks": [
          {
            "type": "status",
            "items": [
              {
                "title": "Retention",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Data residency",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Geofencing",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Compliance",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Reporting",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Legal hold",
                "status": "coming_soon",
                "lessonId": null
              },
              {
                "title": "Governance mode",
                "status": "available",
                "lessonId": null
              },
              {
                "title": "Auditing",
                "status": "available",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "Your next step",
        "blocks": [
          {
            "type": "p",
            "text": "Gather your current retention rules, storage regions, and latest restore-drill report, then review them with your legal counsel or auditor. To walk through your backup evidence and governance settings with Digerati Experts, call PHONE."
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m11-01",
    "kind": "lesson",
    "moduleId": "m11",
    "moduleTitle": "Compliance & Governance",
    "title": "Retention",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Retention is the rule that decides how long your backup copies are kept before they are retired and deleted. Good retention rules are set per client and per type of data, matching what your business operations, contracts, and regulators require."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Retention is both a legal duty and a storage cost. Keep backups for too short a time, and a problem discovered weeks later—such as silent data corruption or an undetected breach—cannot be recovered. Keep backups forever without a reason, and you pay to store stale data while also holding onto sensitive records longer than privacy rules or contracts allow. Clear retention rules balance recovery safety, legal obligations, and predictable storage budgets."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Each backup plan defines how many daily, weekly, monthly, or yearly restore points are kept and when older points expire. Once a restore point passes its retention window—and is not held by a lock or legal hold—an automated cleanup process removes it to free space. Different rules can apply to different systems, such as keeping financial ledgers longer than temporary work files."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Mesa Verde Accounting, a fictional regional bookkeeping firm. Their tax files had to remain recoverable for several years under client engagement terms, while their marketing team's draft graphics only needed short-term protection. When they separated retention into two clear rules instead of keeping everything indefinitely, they protected their tax archives for audits and stopped paying to store years of outdated design drafts."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "How are retention periods set for our different systems—such as email, accounting, and everyday file shares?",
                "lessonId": null
              },
              {
                "text": "What happens when a backup reaches the end of its retention window, and can a mistake or attacker shorten that window early?",
                "lessonId": null
              },
              {
                "text": "Can you show us a plan summary or retention report listing the exact keep-times for each of our workloads?",
                "lessonId": null
              },
              {
                "text": "Do your retention rules align with the laws and contracts that apply to our industry—and should we review them with our own counsel or auditor?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today Retention is a field in each client plan. DE delivers backup and retention through established provider services. DE does not certify any client for any framework; check with your own counsel or auditor on required retention periods."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Legal hold",
                "lessonId": "bc-m11-06"
              },
              {
                "text": "Compliance",
                "lessonId": "bc-m11-04"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What two problems happen when retention is either too short or too long?",
                "a": "Too short means you cannot recover from older incidents; too long increases storage costs and keeps sensitive data past when it should be deleted."
              },
              {
                "q": "Should every folder and system in a company use the same retention period?",
                "a": "No; retention should match the business value and legal requirements of each type of data."
              },
              {
                "q": "Who should confirm whether your retention periods satisfy your industry's legal rules?",
                "a": "Your own legal counsel or auditor; a backup provider can enforce the schedule you choose, but DE does not certify any client."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m11-02",
    "kind": "lesson",
    "moduleId": "m11",
    "moduleTitle": "Compliance & Governance",
    "title": "Data residency",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Data residency means pinning your backup copies to a specific country or geographic region so they stay inside approved borders. Instead of letting cloud storage place files wherever space is cheapest, residency keeps backups in designated data-center regions."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Some laws, government contracts, and enterprise customer agreements require your data—including every backup copy—to remain inside a specific country or region. If a provider replicates your backups across borders without telling you, you can breach a client contract or trigger regulatory penalties even if no data was ever stolen. Knowing and controlling where your backups live protects both your legal standing and your eligibility for regulated contracts."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "When backup storage is set up, the administrator selects a specific cloud region or physical location that matches your business requirements. Backup traffic and offsite copies are directed only to storage targets inside that approved region. Periodic checks confirm that secondary copies or replicas have not been placed outside the chosen boundary."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Imagine Northstar Health Analytics, a fictional clinical-data consultancy. When bidding on a hospital contract, the hospital's procurement team asked for written confirmation that all patient-related backups stayed strictly inside the United States. Because Northstar had configured regional storage targets and documented where their primary and secondary backup locations sat, they answered the questionnaire accurately and won the contract without last-minute data migrations."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "In which exact countries or cloud regions are our primary and secondary backup copies stored?",
                "lessonId": null
              },
              {
                "text": "If you replicate backups for disaster recovery, do those replicas stay within the same approved country or region?",
                "lessonId": null
              },
              {
                "text": "Can you provide documentation or a storage-location report showing the region assigned to each of our backup vaults?",
                "lessonId": null
              },
              {
                "text": "How do you prevent a technician from accidentally selecting an unapproved region when adding new storage?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today Region is chosen per storage location in DE's records. DE delivers backup storage through established provider services. DE does not certify any client for residency compliance; check with your own counsel or auditor on where your data must reside."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Geofencing",
                "lessonId": "bc-m11-03"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What does data residency control?",
                "a": "The specific country or geographic region where your backup data is stored."
              },
              {
                "q": "Why can georedundancy conflict with data residency if you are not careful?",
                "a": "Copying backups to distant regions for disaster safety could cross a national or legal border if the secondary region is not approved."
              },
              {
                "q": "A client asks you to prove your backups stay inside a single country. What should you ask your provider for?",
                "a": "A storage-location report or configuration record showing the exact region for every primary and secondary backup vault."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m11-03",
    "kind": "lesson",
    "moduleId": "m11",
    "moduleTitle": "Compliance & Governance",
    "title": "Geofencing",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Geofencing is an automated technical boundary that blocks backup data from being stored in, replicated to, or accessed from outside approved geographic regions. While data residency is the policy saying where data should live, geofencing is the fence that stops data from crossing the line."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Policies written on paper are easy to violate by accident during a busy migration or late-night troubleshooting session. Geofencing enforces residency rules automatically so a human mistake cannot silently send your backups to an unapproved country. It also adds a layer of access protection by blocking administrative sign-ins or restore attempts coming from unexpected regions, reducing exposure to foreign credential-theft attacks."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "The backup platform or storage provider checks the geographic location of target storage buckets and incoming access requests against an approved allow-list. Any attempt to write backup data to an unapproved region—or to sign in from a blocked location—is automatically rejected and logged. Administrators can review blocked attempts as part of routine security oversight."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Harborline Defense Supply, a fictional precision-parts vendor working with domestic aerospace manufacturers. Their contracts strictly forbade storing technical drawings outside approved domestic regions. When an engineer tried to test a new cloud storage bucket in a different country, an automated geofence blocked the connection immediately, preventing a contract violation before a single file left the office."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Do you support automated geofencing to block backups from being written outside approved regions, or is region selection manual?",
                "lessonId": null
              },
              {
                "text": "Can you also restrict backup console sign-ins and restore actions by geographic location?",
                "lessonId": null
              },
              {
                "text": "What happens if someone tries to configure storage in an unapproved region—is it blocked automatically and logged?",
                "lessonId": null
              },
              {
                "text": "Can you show us a policy or test log proving geographic restrictions are enforced?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services, where region selection is handled at the storage-location level. DE does not certify any client; check with your own counsel or auditor on geographic requirements. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Data residency",
                "lessonId": "bc-m11-02"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "How does geofencing differ from a data residency policy?",
                "a": "Data residency is the rule stating where data must stay, while geofencing is the automated technical control that blocks data or access outside that boundary."
              },
              {
                "q": "Why is automated geofencing safer than relying on staff to pick the right region manually?",
                "a": "Manual choices can go wrong during urgent changes; automated geofencing stops an unapproved region before data moves."
              },
              {
                "q": "Besides blocking where backups are stored, what else can geofencing protect?",
                "a": "It can block administrative logins and restore requests coming from unapproved countries or regions."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m11-04",
    "kind": "lesson",
    "moduleId": "m11",
    "moduleTitle": "Compliance & Governance",
    "title": "Compliance",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Compliance means meeting the legal, regulatory, and contractual rules that apply to your business—such as HIPAA for healthcare, GDPR for European personal data, or SOX for financial reporting. In backup and recovery, compliance is about having the right protections in place and being able to prove they work."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Backup is where regulators and insurers look for proof that you can actually recover. When a healthcare clinic, financial firm, or government contractor faces an audit or a cyber insurance renewal, auditors rarely take \"we have backups\" at face value. They ask for written retention policies, encryption evidence, access logs, and dated restore tests. Failing to produce that proof can mean higher insurance premiums, lost contracts, or regulatory fines."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Compliance starts with identifying which frameworks or contracts govern your business, usually with help from your legal counsel or auditor. Your technology team then maps technical controls—such as encryption, access limits, retention, and recovery drills—to those rules and collects dated reports as ongoing evidence."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Picture Oakridge Physical Therapy, a fictional outpatient clinic group. During their annual cyber insurance renewal and a hospital partner review, the clinic was asked to show how patient records were backed up, encrypted, and tested. Instead of scrambling for screenshots, Oakridge shared their backup evidence report, retention plan, and latest drill results, then reviewed the package with their compliance counsel to confirm everything matched their obligations."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "What compliance evidence—such as encryption records, retention plans, access logs, and drill reports—can you generate for our auditors or insurer?",
                "lessonId": null
              },
              {
                "text": "How do your backup controls map to common frameworks like HIPAA, GDPR, or SOX?",
                "lessonId": null
              },
              {
                "text": "Will you work alongside our legal counsel or external auditor when they review our backup documentation?",
                "lessonId": null
              },
              {
                "text": "Can you show us a sample evidence report so we can see what an auditor will actually receive?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE produces an evidence report. DE does not certify any client for any framework; always check with your own counsel or auditor to confirm compliance. DE delivers backup through established provider services."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Reporting",
                "lessonId": "bc-m11-05"
              },
              {
                "text": "Retention",
                "lessonId": "bc-m11-01"
              },
              {
                "text": "Auditing",
                "lessonId": "bc-m11-08"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "Why do regulators and cyber insurers ask for backup drill reports and logs?",
                "a": "They want objective proof that backups are protected and can actually be restored, not just a verbal promise."
              },
              {
                "q": "Does using a compliant backup provider automatically make your company certified?",
                "a": "No; DE does not certify any client, and your own counsel or auditor must determine whether your full business practices meet a given framework."
              },
              {
                "q": "What should a founder gather before an insurance renewal or partner audit?",
                "a": "Current retention policies, encryption and access-control records, and dated restore drill evidence reports."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m11-05",
    "kind": "lesson",
    "moduleId": "m11",
    "moduleTitle": "Compliance & Governance",
    "title": "Reporting",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Reporting is the regular delivery of clear summaries, readiness grades, and restore logs tailored for business owners, insurers, and auditors. Instead of raw technical console screens, reporting puts backup health, retention settings, and drill outcomes into a readable record you can file or share."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "A report turns invisible protection into something you can show. Most executives never log into a backup console, yet they are the ones who sign insurance applications, answer customer security questionnaires, and face auditors. Without regular reporting, you only find out a backup stopped running or a drill failed after an outage. Clear, dated reports give leadership confidence and create a paper trail before anyone asks for it."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "The management system gathers job results, restore-drill outcomes, and plan settings into a structured summary. Owners can print or export a formatted evidence report on demand—or receive it on a set schedule—to review readiness and store alongside corporate compliance records."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Imagine Silverline Financial Advisors, a fictional wealth-management firm. Before their annual regulatory review, their operations director needed to brief the partners and outside examiner on business continuity. Rather than asking IT to paste dozens of raw screenshots into a slide deck, Silverline pulled a printable drill evidence report and readiness grade that showed recent test results, target recovery times, and retention rules in plain English."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "What regular reports do you provide to business leadership, and in what format (printable PDF, summary email, or portal view)?",
                "lessonId": null
              },
              {
                "text": "Do your reports include actual restore-drill results and readiness grades, not just \"backup job succeeded\" messages?",
                "lessonId": null
              },
              {
                "text": "Can we get an evidence report on demand when an insurer or client asks for proof?",
                "lessonId": null
              },
              {
                "text": "Can you show us a sample report from an actual drill so we can see how clear it is for non-technical executives?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE produces a printable drill evidence report and readiness grade. DE delivers backup execution through established provider services. DE does not certify any client; check with your own counsel or auditor on what documentation your business must keep."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Compliance",
                "lessonId": "bc-m11-04"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "Why should a founder care about backup reporting if they never plan to run a restore themselves?",
                "a": "Reports give leadership visibility into whether backups are healthy and provide ready-made evidence for insurers, clients, and auditors."
              },
              {
                "q": "Why is a \"job succeeded\" email not enough on its own?",
                "a": "It does not prove a restore actually works; reports should include restore-drill evidence and readiness checks."
              },
              {
                "q": "What should you ask a provider for before signing a contract if reporting matters to your board or insurer?",
                "a": "A sample printable evidence report so you can see what information is included and how readable it is."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m11-06",
    "kind": "lesson",
    "moduleId": "m11",
    "moduleTitle": "Compliance & Governance",
    "title": "Legal hold",
    "minutes": 7,
    "status": "coming_soon",
    "sourceStatus": "Planned",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Legal hold is a safeguard that freezes specific backup data so it cannot be deleted or overwritten—even after its normal retention period expires. When a legal hold is active, automated cleanup and pruning rules skip the held data until an authorized person lifts the hold."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "When a lawsuit, regulatory inquiry, or employment dispute starts, deleting the wrong file—even through routine automated backup expiration—is a serious legal problem. Courts and regulators can penalize a company for losing relevant records once a dispute is reasonably anticipated. Legal hold lets your business pause normal deletion on the affected mailboxes, folders, or servers without forcing you to keep everything else forever."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "When legal counsel identifies a matter requiring preservation, an administrator places a hold flag on the relevant client data or restore points. The backup system checks for active holds before running any pruning or expiration job and leaves held items untouched until the hold is formally released."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Canyon Rim Construction, a fictional commercial builder. A subcontractor filed a contract dispute over change orders from a project that had wrapped up several months earlier. Canyon Rim's attorney immediately issued a preservation notice for project emails and site logs. Because those records were approaching their normal expiration window, placing a legal hold froze the relevant backup snapshots so nothing was pruned while the dispute played out."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Can we place a legal hold on specific users, folders, or backup sets so automated retention cleanup does not delete them?",
                "lessonId": null
              },
              {
                "text": "Who has authority to place or remove a legal hold, and is that action recorded in an audit log?",
                "lessonId": null
              },
              {
                "text": "How does a legal hold interact with normal pruning and storage quotas—can a full disk force held data to be deleted?",
                "lessonId": null
              },
              {
                "text": "Can you show us how a hold is verified or reported so our legal counsel has proof the data is preserved?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE delivers backup through established provider services. DE does not certify any client or give legal advice; check with your own counsel or auditor whenever a preservation duty arises. The DE capability this lesson describes is coming soon."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Retention",
                "lessonId": "bc-m11-01"
              },
              {
                "text": "Object Lock (locking)",
                "lessonId": "bc-m08-03"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What does a legal hold do to normal backup retention rules?",
                "a": "It freezes specific data so automated pruning cannot delete it, even after its normal retention period ends."
              },
              {
                "q": "Why is relying on \"routine automated deletion\" not an excuse during a lawsuit?",
                "a": "Once a dispute or investigation begins, businesses generally have a duty to preserve relevant records and stop routine deletion of them."
              },
              {
                "q": "Who should advise your company on when to place or lift a legal hold?",
                "a": "Your own legal counsel; a backup provider applies the hold you request, and DE does not give legal advice or certify compliance."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m11-07",
    "kind": "lesson",
    "moduleId": "m11",
    "moduleTitle": "Compliance & Governance",
    "title": "Governance mode",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Partly in place",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Governance mode has two connected meanings in backup: first, a specific storage lock setting where only specially authorized people can override retention before it expires; and second, the broader backup governance rules that decide who can change policies, who must approve changes, and how exceptions are tracked."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "Governance defines who can change what and who approves it. Without clear governance, a well-meaning technician or an executive in a hurry can weaken retention, unlock storage, or alter a backup target without anyone noticing. At the same time, businesses sometimes need a controlled way to clean up misconfigured test data—which is why governance mode balances strict protection with documented, owner-approved exceptions rather than leaving storage completely unguarded."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "In object storage, governance mode protects backup objects from casual deletion while still allowing an account with special override permission to remove them if genuinely needed. At the management layer, backup governance pairs those lock settings with approval rules—such as requiring an owner to sign off before storage targets or lock modes can be changed."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Imagine High Plains Logistics, a fictional warehousing company. A new IT contractor wanted to save space by shortening retention and clearing out older backup buckets. Because the company used governance rules requiring owner approval for any storage change, the request paused and alerted the CFO. Leadership reviewed the buckets, kept their required archive intact, and only approved removing an old test folder."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Are our backup buckets protected with a lock mode, and is it set to governance mode or strict compliance mode?",
                "lessonId": null
              },
              {
                "text": "Who holds the special permission to override a governance lock or shorten retention?",
                "lessonId": null
              },
              {
                "text": "Does your platform require explicit owner approval before anyone can change storage targets or lock settings?",
                "lessonId": null
              },
              {
                "text": "Can you show us an audit log or policy report proving who approved recent storage or retention changes?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE reads the lock mode on client storage. DE delivers backup through established provider services. DE does not certify any client; check with your own counsel or auditor on which lock mode your rules require."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Object Lock (locking)",
                "lessonId": "bc-m08-03"
              },
              {
                "text": "Role-based access control (RBAC)",
                "lessonId": "bc-m09-06"
              },
              {
                "text": "Auditing",
                "lessonId": "bc-m11-08"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "What is the difference between governance mode and having no lock at all?",
                "a": "With no lock, any standard admin can delete backups early; governance mode blocks normal deletion and allows overrides only by specially authorized approvers."
              },
              {
                "q": "Why is owner approval important for storage and lock changes?",
                "a": "It prevents a single technician or compromised account from quietly weakening your protection or deleting backup targets."
              },
              {
                "q": "If your industry requires strict, un-overridable locks, who should confirm whether governance mode is enough?",
                "a": "Your own legal counsel or auditor; DE does not certify any client for any framework."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "bc-m11-08",
    "kind": "lesson",
    "moduleId": "m11",
    "moduleTitle": "Compliance & Governance",
    "title": "Auditing",
    "minutes": 7,
    "status": "available",
    "sourceStatus": "Available today",
    "sections": [
      {
        "heading": "What it is",
        "blocks": [
          {
            "type": "p",
            "text": "Auditing is keeping a tamper-evident, permanent record of who did what, when they did it, and what changed across your backup environment. While general logging tracks routine system activity, auditing focuses on accountability—capturing sensitive actions like restores, policy edits, key access, and storage changes in a form that cannot be quietly erased."
          }
        ]
      },
      {
        "heading": "Why it matters to your business",
        "blocks": [
          {
            "type": "p",
            "text": "An audit trail answers hard questions after an incident and satisfies auditors. If a critical backup is deleted, a retention rule is shortened, or a sensitive database is restored to an unfamiliar location, leadership needs to know exactly who authorized and executed that action. Auditors and cyber insurers also look for tamper-evident audit trails as proof that your company maintains real oversight over its data."
          }
        ]
      },
      {
        "heading": "How it works",
        "blocks": [
          {
            "type": "p",
            "text": "Before a sensitive or live backup action runs, the platform writes an immutable audit event recording the actor, timestamp, target system, and requested change. Because audit events are written separately from everyday operational edits, a user cannot cover their tracks by deleting the record of what they just did."
          }
        ]
      },
      {
        "heading": "A real-world example",
        "blocks": [
          {
            "type": "p",
            "text": "Consider Valley Forge Payroll Services, a fictional regional payroll processor. During an external audit, an examiner asked who had triggered a full database restore three months earlier and why. Valley Forge's provider pulled the audit trail, which showed the exact timestamp, the authorized technician, the owner approval reference, and the linked support ticket. The examiner accepted the record immediately without further delay."
          }
        ]
      },
      {
        "heading": "What to ask a provider",
        "blocks": [
          {
            "type": "ol",
            "items": [
              {
                "text": "Which backup actions generate a tamper-evident audit event—does it cover restores, retention changes, and storage edits?",
                "lessonId": null
              },
              {
                "text": "Is the audit event written before a live action runs, and can anyone—even an administrator—edit or delete past audit entries?",
                "lessonId": null
              },
              {
                "text": "How long are audit records kept, and how quickly can we export them for an investigator or external auditor?",
                "lessonId": null
              },
              {
                "text": "Can you show us a sample audit trail from our account showing a recent policy change or test restore?",
                "lessonId": null
              }
            ]
          }
        ]
      },
      {
        "heading": "How DE handles it today",
        "blocks": [
          {
            "type": "p",
            "text": "Today DE writes an audit event before every live backup action. DE delivers the underlying backup execution through established provider services. DE does not certify any client; check with your own counsel or auditor on your audit-trail retention requirements."
          }
        ]
      },
      {
        "heading": "Related lessons",
        "blocks": [
          {
            "type": "ul",
            "items": [
              {
                "text": "Logging",
                "lessonId": "bc-m09-07"
              },
              {
                "text": "Compliance",
                "lessonId": "bc-m11-04"
              }
            ]
          }
        ]
      },
      {
        "heading": "Quick check",
        "blocks": [
          {
            "type": "quiz",
            "items": [
              {
                "q": "How does auditing differ from basic system logging?",
                "a": "Auditing focuses on a tamper-evident accountability trail of sensitive human and administrative actions, not just routine system messages."
              },
              {
                "q": "Why should an audit event be written before a live backup action runs?",
                "a": "Recording the action upfront ensures there is a permanent record even if the action fails, is interrupted, or is challenged later."
              },
              {
                "q": "What makes an audit trail trustworthy to an external auditor?",
                "a": "That it captures who did what and when, and cannot be altered or deleted by the person performing the action."
              }
            ]
          }
        ]
      }
    ]
  }
];
