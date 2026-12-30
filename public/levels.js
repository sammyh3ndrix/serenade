// How far each beat is turned up or down, in dB, so they all sound equally loud. Measured, not written by hand. A name ending in ~ is the plain version of a beat that also has a hand-made one.
export const LEVELS = {
  "aboriginal": -0.3, "acid": -1.1, "afrobeat": 1, "afrobeats": -1.8, "amapiano": -2.9, "ambient": 3.4, "ambient-house": -5.8, "arabic": 1.7, "bachata": -0.9, "bagpipe":
  0.7, "baile-funk": -1.6, "balinese": 1.3, "balkan-brass": 0, "banda": -3.4, "baroque": 1.1, "based-music": -4.4, "baul": 0.2, "bay-area-rap": 0.8, "bebop": -2,
  "bhajan": 8.7, "bhangra": 2.5, "big-band": -0.9, "bluegrass": 1.3, "blues": 0.1, "bolero": 4.2, "bollywood": 0.4, "boogie-woogie": -1.8, "boom-bap": -3.6, "boom-bap~":
  -1, "bossa-nova": 0.9, "breakbeat": -3.9, "breakdown": -6.1, "buddhist": 4.9, "bulgarian": 3.4, "cajun": 2.2, "calypso": -1.7, "candombe": 0.1, "capoeira": -0.1,
  "carnatic": 9, "caucasus": 1.7, "celtic-jig": -1.4, "cha-cha": 2.5, "chaabi": -3.1, "chacarera": -1.2, "chamber": 1.6, "chant": 2, "childrens": 2.7, "chillwave": -3.1,
  "chinese": 4.8, "chinese-opera": 3.7, "chiptune": 5.3, "chopped-and-screwed": -2.3, "choral": -3.1, "choro": 0, "city-pop": -3.2, "cloud-rap": -3.2, "contemporary-rnb":
  -2.3, "cool-jazz": 0.9, "corrido-tumbado": -2.4, "country": 5.4, "crunk": 1.4, "csardas": 2.2, "cumbia": 0.4, "dabke": 4.1, "dance-pop": -1.9, "dancehall": -2.6,
  "dangdut": 3.1, "danzon": 3.1, "dariacore": -7.7, "desert-blues": -0.4, "digicore": -6.8, "disco": -3.2, "dixieland": 0.8, "djembe": 1.8, "dnb": -4.9, "doo-wop": -3.1,
  "doom": -0.4, "downtempo": -1.6, "dream-pop": 2, "drill": -3.2, "dub-and-toasting": -3.7, "dubstep": -1.2, "ebm": -2.5, "electro": -1.4, "emo": -3.3, "emo-rap": -4,
  "enka": -0.6, "ethio": -2.5, "extreme-metal": -7.9, "fado": -2.8, "festejo": 0.5, "film-score": 3.3, "flamenco": 2.4, "folk": -2.8, "folk-ballads": -0.8, "footwork":
  -3.4, "forro": 0, "free-jazz": -3.1, "frevo": -3.4, "funana": -2.1, "funk": -1.3, "future-bass": -7.1, "future-funk": -3, "g-funk": -1.9, "gamelan": 0.6, "garage-rock":
  -2.4, "gnawa": 0.7, "gospel": -0.2, "gqom": -6, "grime": -0.5, "griot": -6.4, "grunge": -3.1, "gwo-ka": -2.1, "gypsy-jazz": -1.6, "hardcore-punk": -4.1, "hardstyle":
  -2.2, "hawaiian": 1, "highlife": -0.8, "hindustani": 9, "hip-hop": -2.4, "holiday": 1.4, "house": -3.1, "house~": -1.8, "huapango": -0.9, "huayno": -1.2, "hyperpop":
  -3.3, "hyphy": -0.7, "idm": -7.5, "impressionist-classical": -1.9, "industrial": -1.7, "isicathamiya": -5.7, "italo-disco": -3.4, "j-pop": -3.5, "japanese": -1.2,
  "jazz": -2.9, "jazz-fusion": -2.1, "jazz-rap": -2.7, "jazz~": 0.3, "jerk": -5.8, "jersey-club": -3.3, "joropo": -0.6, "jota": 4.9, "jungle": -8.4, "k-pop": -2.7,
  "kazakh": 1.3, "kecak": -4.2, "keroncong": -1.9, "khaliji": 2.6, "klezmer": -0.8, "korean": 5, "krautrock": -3, "krushclub": -7.7, "kulintang": -4.4, "kwaito": -2.7,
  "latin-jazz": -0.6, "lo-fi-hip-hop": -2.2, "mambo": 0.1, "march": -4, "mazurka": 2.2, "mbalax": -3.7, "mbira": 0.9, "medieval": -0.8, "memphis-rap": -2, "mento": 8.1,
  "merengue": -2.5, "metal": -5.2, "milonga": 3.6, "minimalism": -5, "mizrahi": 1.4, "modernist": 7.6, "morna": 2.8, "musette": 1.4, "musique-concrete": 7.7,
  "native-american": -2.3, "noise-music": -4.7, "noise-rock": -3.6, "nordic": 5, "norteno": 1.4, "opera": -4.2, "operetta": 1.4, "orchestral": 0.3, "ottoman": -2.5,
  "pasodoble": -2.7, "persian": 0.5, "persian-classical": 2.8, "phonk": 1.3, "plugg": -4.8, "pluggnb": -4.7, "polka": -0.3, "polynesian": -0.9, "polyphony": -4.4, "pop":
  -0.4, "pop-ballad": 1.7, "post-punk": -3.9, "post-rock": 0.7, "prog-rock": -2.7, "psychedelic-rock": -1.4, "psytrance": -2.6, "punk": -4.5, "qawwali": 7.2, "rage":
  -2.3, "ragtime": -1.1, "rai": -1.1, "ranchera": 0.2, "rebetiko": 2.3, "reel": -1.8, "reggae": -2.3, "reggaeton": -2.9, "renaissance": -3.1, "rnb": -2.2, "rock": -2.7,
  "rock-and-roll": -3.1, "romanian": -2.4, "rumba": 1.8, "rumba-flamenca": 2.5, "russian": 3.1, "sad-rap-drain-gang": -3.3, "salsa": 0.4, "samba": 1, "sardana": 2.3,
  "schlager": -2.7, "second-line": -2.2, "sega": -2.4, "sertanejo": -0.1, "shoegaze": -3, "sigilkore": -7.1, "ska": 2.9, "smooth-jazz": 1.9, "soca": -2.8, "solo-piano":
  -0.2, "son-cubano": 0.9, "soukous": -2.2, "soul": -0.9, "southern-hip-hop": -0.8, "spirituals-and-work-songs": 1.3, "spoken-word": 2.9, "surf": -5.4, "synth-pop": -2.4,
  "taarab": 0.5, "taiko": 0.2, "tango": -1.3, "tarantella": 2.2, "techno": -3.1, "thai": 0.3, "thrash": -2.3, "throat-singing": -1.6, "trance": -2.5, "trap": -4, "trap~":
  -1.5, "trip-hop": -6.5, "trova": -1.6, "turkish": 6.1, "uk-garage": -2.1, "vaporwave": -0.7, "vietnamese": 3.9, "waltz": 8.6, "west-coast-hip-hop": -1.7, "yodel": -3.3,
  "yoik": -1.3, "zouk": -0.9,
};
