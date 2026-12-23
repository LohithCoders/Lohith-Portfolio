export type HeroThreadIcon = 'intelligence' | 'agents' | 'engineering' | 'automation' | 'research' | 'product' | 'curiosity' | 'learning';

export type HeroThread = {
  id: string;
  slug: string;
  label: string;
  icon: HeroThreadIcon;
  side: 'left' | 'right';
  desktopTop: string;
  mobileTop: string;
  swingDuration: string;
  swingDelay: string;
};

export const heroThreads: HeroThread[] = [
  {id:'hero-thread-intelligence',slug:'artificial-intelligence',label:'Artificial Intelligence',icon:'intelligence',side:'left',desktopTop:'20%',mobileTop:'18%',swingDuration:'8.2s',swingDelay:'-1.4s'},
  {id:'hero-thread-agents',slug:'multi-agent-systems',label:'Multi-Agent Systems',icon:'agents',side:'left',desktopTop:'41%',mobileTop:'38%',swingDuration:'9.1s',swingDelay:'-3.1s'},
  {id:'hero-thread-engineering',slug:'creative-engineering',label:'Creative Engineering',icon:'engineering',side:'left',desktopTop:'65%',mobileTop:'58%',swingDuration:'7.8s',swingDelay:'-2.2s'},
  {id:'hero-thread-automation',slug:'automation',label:'Automation',icon:'automation',side:'left',desktopTop:'82%',mobileTop:'76%',swingDuration:'8.8s',swingDelay:'-4.3s'},
  {id:'hero-thread-research',slug:'research-exploration',label:'Research & Exploration',icon:'research',side:'right',desktopTop:'20%',mobileTop:'18%',swingDuration:'8.7s',swingDelay:'-2.5s'},
  {id:'hero-thread-product',slug:'product-development',label:'Product Development',icon:'product',side:'right',desktopTop:'41%',mobileTop:'38%',swingDuration:'7.9s',swingDelay:'-0.8s'},
  {id:'hero-thread-curiosity',slug:'curiosity-innovation',label:'Curiosity & Innovation',icon:'curiosity',side:'right',desktopTop:'65%',mobileTop:'58%',swingDuration:'9.3s',swingDelay:'-3.7s'},
  {id:'hero-thread-learning',slug:'continuous-learning',label:'Continuous Learning',icon:'learning',side:'right',desktopTop:'82%',mobileTop:'76%',swingDuration:'8.4s',swingDelay:'-1.9s'},
];
