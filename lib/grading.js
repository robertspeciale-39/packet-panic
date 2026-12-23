// Only curated equivalences can earn automatic credit. Never infer meaning from edit distance.
const families=[
 ['two factor authentication','two-factor authentication','2fa'],
 ['multifactor authentication','multi-factor authentication','multi factor authentication','mfa'],
 ['virtual private network','vpn'],['domain name system','dns'],
 ['internet protocol','ip'],['ip address','internet protocol address'],['secure shell','ssh'],['file transfer protocol','ftp'],['transmission control protocol','tcp'],['user datagram protocol','udp'],['dynamic host configuration protocol','dhcp'],['access control list','acl'],['intrusion detection system','ids'],['intrusion prevention system','ips'],['denial of service attack','dos attack','denial-of-service attack','denial of service','denial-of-service'],['remote desktop protocol','rdp'],
 ['malware','malicious software'],
 ['antivirus','anti-virus','antivirus software'],['passphrase','pass phrase'],
 ['wireless access point','wifi access point','wi-fi access point'],
 

 ['distributed denial of service','distributed denial-of-service','ddos','ddos attack'],
 ['hard disk drive','hard drive','hdd'],['solid state drive','solid-state drive','ssd'],
 ['central processing unit','cpu','processor'],['random access memory','ram'],
 ['united states','united states of america','usa','u.s.a.','us','u.s.'],
 ['united kingdom','uk','u.k.'],['netherlands','the netherlands'],
 ['rocky mountains','the rockies','rockies'],['mount everest','mt everest','everest'],
 ['mountain range','mountain chain']
]
const synonyms=new Map(families.flatMap(group=>group.map(word=>[word,group])))
const norm=s=>s.trim().toLowerCase().replace(/\s+/g,' ')
const countable=new Set('account adapter address alert algorithm antenna application archive asset attack backup bank bay beach bot bridge browser building cable capital certificate challenge channel chip cipher city class client cloud code command computer connection continent control cookie country credential cyberattack database desert device directory disk domain drive email endpoint event executable exploit extension file filter firewall folder forest gateway glacier group hacker hash hill host hub incident interface island key keyboard lake language laptop layer link location machine message monitor mountain network node ocean office packet password patch path permission phone policy port process program protocol proxy range region request resource river role router rule scanner screen sea sensor server service session site socket state subnet switch system team threat token tool tree tunnel update user valley virus volcano vulnerability website workstation zone'.split(' '))
function plural(s){
 const word=s.split(' ').at(-1)
 if(!countable.has(word)||/\d/.test(s))return
 if(word==='virus'||word==='volcano')return s+'es'
 if(/[^aeiou]y$/.test(word))return s.slice(0,-1)+'ies'
 return s+(/(ss|sh|ch|x|z)$/.test(word)?'es':'s')
}
function equivalent(a,b){
 return synonyms.get(a)?.includes(b)||plural(a)===b||plural(b)===a
}
function near(a,b){
 if(Math.abs(a.length-b.length)>1)return false
 if(a.length>b.length)return near(b,a)
 let i=0
 while(i<a.length&&a[i]===b[i])i++
 if(a.length<b.length)return a.slice(i)===b.slice(i+1)
 return a.slice(i+1)===b.slice(i+1)||
  (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
}
// Bounded second edit for longer words only.
function two(a,b){
 if(Math.abs(a.length-b.length)>2)return false
 let i=0
 while(i<a.length&&a[i]===b[i])i++
 return near(a.slice(i+1),b.slice(i))||near(a.slice(i),b.slice(i+1))||
  near(a.slice(i+1),b.slice(i+1))||
  (a[i]===b[i+1]&&a[i+1]===b[i]&&near(a.slice(i+2),b.slice(i+2)))
}
function match(groups,input,level='Standard'){
 const word=norm(input)
 const exact=groups.findIndex(group=>group.some(x=>norm(x)===word))
 if(exact>=0)return {index:exact,credit:true}
 if(level==='Strict')return
 const fuzzy=word.length>=4&&/^\p{L}[\p{L} '-]*$/u.test(word)
 let best
 for(const [index,group] of groups.entries()){
  for(const value of group){
   const term=norm(value)
   let rank=0
   if(equivalent(word,term))rank=3
   else if(fuzzy&&term.length>=4&&!/\d/.test(term)){
    if(term.startsWith(word+' ')||near(word,term))rank=2
    else if(level==='Forgiving'&&Math.min(word.length,term.length)>=7&&two(word,term))rank=1
   }
   if(!rank)continue
   if(!best||rank>best.rank)best={index,rank,credit:rank===3}
   else if(rank===best.rank&&index!==best.index)best.index=-1
  }
 }
 if(best&&best.index>=0)return best
}
module.exports=match
