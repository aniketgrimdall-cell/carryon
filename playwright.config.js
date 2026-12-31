export default {
 testDir:'./ui',workers:1,
 use:{channel:'chrome',headless:true,baseURL:'http://127.0.0.1:4197',viewport:{width:1440,height:920}},
 webServer:{command:'node server.mjs',env:{PORT:'4197',CLOTHSY_API_KEY:''},port:4197},
}
