import {copyFileSync, readFileSync,writeFileSync} from 'node:fs'
const assets='public/assets/'
for(const [dir,font] of [['@fontsource-variable/dm-sans','dm-sans-latin-wght-normal'],['@fontsource/instrument-serif','instrument-serif-latin-400-normal'],['@fontsource/instrument-serif','instrument-serif-latin-400-italic']]){
  copyFileSync('node_modules/'+dir+'/files/'+font+'.woff2',assets+font+'.woff2')
  copyFileSync('node_modules/'+dir+'/LICENSE',assets+dir.split('/')[1]+'-LICENSE.txt')
}
copyFileSync('node_modules/lucide-static/LICENSE',assets+'lucide-LICENSE.txt')
const icons='plane footprints landmark waves utensils shopping-basket briefcase-business sun cloud-sun cloud calendar-days map-pin pencil plus check wand-sparkles sparkles luggage circle-help chevron-left chevron-right expand x lock-keyhole lock-keyhole-open arrow-right arrow-left arrow-down-to-line scan-face camera shirt refresh-cw eye columns-2 trash-2 circle-alert weight notebook-tabs list-checks upload move-horizontal'.split(' ')
writeFileSync(assets+'icons.svg','<svg xmlns="http://www.w3.org/2000/svg">'+icons.map(id=>'<symbol viewBox="0 0 24 24" id="'+id+'">'+readFileSync('node_modules/lucide-static/icons/'+id+'.svg','utf8').split(/<svg[^>]*>/)[1].split('</svg>')[0]+'</symbol>').join('')+'</svg>')
