import paltung from "../assets/geojson/paltung.geojson?raw";
import betejam from "../assets/geojson/betejam.geojson?raw";
import binbran from "../assets/geojson/binjaibrandan.geojson?raw";
import bangkopar from "../assets/geojson/bangkinankotokampar.geojson?raw";
import bengtaba from "../assets/geojson/bengkulupenanjung.geojson?raw";
import indraprabu from "../assets/geojson/indralayaprabumulih.geojson?raw";
import inkis from "../assets/geojson/indrapurakisaran.geojson?raw";
import junctionPalembang from "../assets/geojson/junctionpalembang.geojson?raw";
import kutepat from "../assets/geojson/kualatebingparapat.geojson?raw";
import palindra from "../assets/geojson/palembangindralaya.geojson?raw";
import lingkarpku from "../assets/geojson/pekanbaru.geojson?raw";
import pekbang from "../assets/geojson/pekanbarubangkinang.geojson?raw";
import sicipa from "../assets/geojson/sicipa.geojson?raw";
import permai from "../assets/geojson/pekanbarudumai.geojson?raw";
import medbin from "../assets/geojson/medanbinjai.geojson?raw";
import sibanceh from "../assets/geojson/siglibanda.geojson?raw";
import terpeka from "../assets/geojson/terbanggipematangagung.geojson?raw";
import bakter from "../assets/geojson/bakauheniterbanggibesar.geojson?raw";

const traseConfig = [
  {
    id: "paltung",
    name: "Palembang - Betung",
    data: JSON.parse(paltung),
    color: "#2563eb",
    width: 4,
    opacity: 0.85,
  },
  {
    id: "betejam",
    name: "Betung - Tempino - Jambi",
    data: JSON.parse(betejam),
    color: "#2563eb",
    width: 4,
    opacity: 0.85,
  },
  {
    id: "binbran",
    name: "Binjai - Brandan",
    data: JSON.parse(binbran),
    color: "#19f348",
    width: 4,
    opacity: 0.85,
  },
  {
    id: "bangkopar",
    name: "Bangkinang - Kotokampar",
    data: JSON.parse(bangkopar),
    color: "#19f348",
    width: 4,
    opacity: 0.85,
  },
  {
    id: "bengtaba",
    name: "Bengkulu - Taba Penanjung",
    data: JSON.parse(bengtaba),
    color: "#19f348",
    width: 4,
    opacity: 0.85,
  },
  {
    id: "indraprabu",
    name: "Indralaya - Prabumulih",
    data: JSON.parse(indraprabu),
    color: "#19f348",
    width: 4,
    opacity: 0.85,
  },
  {
    id: "inkis",
    name: "Indrapura - Kisaran",
    data: JSON.parse(inkis),
    color: "#19f348",
    width: 4,
    opacity: 0.85,
  },
  {
    id: "junctionPalembang",
    name: "Junction Palembang",
    data: JSON.parse(junctionPalembang),
    color: "#19f348",
    width: 4,
    opacity: 0.85,
  },
  {
    id: "kutepat",
    name: "Kuala Tebing - Parapat",
    data: JSON.parse(kutepat),
    color: "#19f348",
    width: 4,
    opacity: 0.85,
  },
  {
    id: "palindra",
    name: "Palembang - Indralaya",
    data: JSON.parse(palindra),
    color: "#19f348",
    width: 4,
    opacity: 0.85,
  },
  {
    id: "permai",
    name: "Pekanbaru - Dumai",
    data: JSON.parse(permai),
    color: "#19f348",
    width: 4,
    opacity: 0.85,
  },
  {
    id: "pekbang",
    name: "Pekanbaru - Bangkinang",
    data: JSON.parse(pekbang),
    color: "#19f348",
    width: 4,
    opacity: 0.85,
  },
  {
    id: "sicipa",
    name: "Sicincin - Padang",
    data: JSON.parse(sicipa),
    color: "#19f348",
    width: 4,
    opacity: 0.85,
  },
  {
    id: "lingkarpku",
    name: "Lingkar Pekanbaru",
    data: JSON.parse(lingkarpku),
    color: "#2563eb",
    width: 4,
    opacity: 0.85,
  },
  {
    id: "medbin",
    name: "Medan - Binjai",
    data: JSON.parse(medbin),
    color: "#19f348",
    width: 4,
    opacity: 0.85,
  },
  {
    id: "sibanceh",
    name: "Sigli - Banda Aceh",
    data: JSON.parse(sibanceh),
    color: "#19f348",
    width: 4,
    opacity: 0.85,
  },
  {
    id: "terpeka",
    name: "Terbanggi Besar - Pematang Agung",
    data: JSON.parse(terpeka),
    color: "#19f348",
    width: 4,
    opacity: 0.85,
  },
  {
    id: "bakter",
    name: "Bakauheni - Terbanggi Besar",
    data: JSON.parse(bakter),
    color: "#19f348",
    width: 4,
    opacity: 0.85,
  },
];

export default traseConfig;
