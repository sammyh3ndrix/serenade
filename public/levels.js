// How far each beat is turned up or down, in dB, so they all sound equally loud. Measured, not written by hand (tools/set_levels.py). A name ending in ~ is the plain version of a beat that also has a hand-made one.
export const LEVELS = {
  "aboriginal": 4.5, "acid": -1.1, "afrobeat": 0.3, "afrobeats": -1.8, "amapiano": -2.9, "ambient": 4.5, "ambient-house": -5.8, "arabic": -2.5, "bachata": -1.5,
  "bagpipe": 0.2, "baile-funk": -1.3, "balinese": -3.4, "balkan-brass": 0.9, "banda": -2.6, "baroque": -3.5, "based-music": -6.1, "baul": -0.3, "bay-area-rap": 0.8,
  "bebop": -1.3, "bhajan": 0.3, "bhangra": -0.1, "big-band": -1.3, "bluegrass": -3, "blues": 0.1, "bolero": 3.6, "bollywood": -2.2, "boogie-woogie": -1.4, "boom-bap":
  -3.6, "boom-bap~": -0.9, "bossa-nova": 0.5, "breakbeat": -3.7, "breakdown": -6.3, "buddhist": 5.5, "bulgarian": 0.3, "cajun": 1.1, "calypso": -2.2, "candombe": 0.1,
  "capoeira": 0.1, "carnatic": 9, "caucasus": -5.9, "celtic-jig": -0.5, "cha-cha": 2.6, "chaabi": -4.5, "chacarera": -0.6, "chamber": -2.7, "chant": -3, "childrens": 0.6,
  "chillwave": -2.9, "chinese": -3, "chinese-opera": 1, "chiptune": 5.3, "chopped-and-screwed": -2.3, "choral": -6.1, "choro": 0.6, "city-pop": -3.2, "cloud-rap": -4.4,
  "contemporary-rnb": -2.3, "cool-jazz": -0.2, "corrido-tumbado": -1.1, "country": 5.3, "crunk": 1.4, "csardas": -4.9, "cumbia": -1.6, "dabke": -2.1, "dance-pop": -1.9,
  "dancehall": -2.6, "dangdut": 3, "danzon": -4.8, "dariacore": -7.6, "desert-blues": -0.5, "digicore": -8.1, "disco": -4.8, "dixieland": -0.5, "djembe": 2, "dnb": -5,
  "doo-wop": -2, "doom": 1.8, "downtempo": -1.8, "dream-pop": 1.9, "drill": -4.8, "dub-and-toasting": -3.7, "dubstep": -1.2, "ebm": -2.7, "electro": -1.4, "emo": -3.2,
  "emo-rap": -4.9, "enka": 0.8, "ethio": -2.4, "extreme-metal": -10.2, "fado": -3, "festejo": 0.3, "film-score": -4.2, "flamenco": 1.9, "folk": -1.5, "folk-ballads": 0.6,
  "footwork": -3.1, "forro": -2, "free-jazz": -3, "frevo": -3.7, "funana": -2.6, "funk": -1.3, "future-bass": -7.1, "future-funk": -3.7, "g-funk": -1.9, "gamelan": -2.7,
  "garage-rock": -1.8, "gnawa": -2.6, "gospel": -2.9, "gqom": -5.9, "grime": -0.5, "griot": -5.7, "grunge": -2.5, "gwo-ka": -0.9, "gypsy-jazz": -1.4, "hardcore-punk":
  -3.6, "hardstyle": -3, "hawaiian": 0.2, "highlife": -0.7, "hindustani": 9, "hip-hop": -2.5, "holiday": -2.3, "house": -3.2, "house~": -2.1, "huapango": -3.4, "huayno":
  -2.5, "hyperpop": -3.7, "hyphy": -0.7, "idm": -7.3, "impressionist-classical": -3.5, "industrial": -5.2, "isicathamiya": -0.7, "italo-disco": -3.4, "j-pop": -3.7,
  "japanese": -3.4, "jazz": -2.9, "jazz-fusion": -2.1, "jazz-rap": -2.6, "jazz~": 0.3, "jerk": -4.3, "jersey-club": -3.2, "joropo": -3, "jota": -1.2, "jungle": -8.4,
  "k-pop": -2.7, "kazakh": 1.4, "kecak": 0.9, "keroncong": -5.5, "khaliji": -1.2, "klezmer": -1.1, "korean": -3.1, "krautrock": -2.9, "krushclub": -7.6, "kulintang":
  -6.2, "kwaito": -2.5, "latin-jazz": -0.8, "lo-fi-hip-hop": -2.1, "mambo": -0.2, "march": -2.9, "mazurka": 1.7, "mbalax": -4.1, "mbira": 3.3, "medieval": -0.2,
  "memphis-rap": -1.9, "mento": 3.7, "merengue": -3.2, "metal": -5.7, "milonga": 0.2, "minimalism": -9.5, "mizrahi": -4.1, "modernist": 4.9, "morna": 1.9, "musette":
  -2.6, "musique-concrete": 4, "native-american": 2.1, "noise-music": -6.5, "noise-rock": -7.5, "nordic": 1.8, "norteno": 1.9, "opera": -3.7, "operetta": 1.5,
  "orchestral": -3.8, "ottoman": -3, "pasodoble": -1.5, "persian": -6.6, "persian-classical": 0, "phonk": 1.3, "plugg": -3.9, "pluggnb": -4.3, "polka": 0.8, "polynesian":
  -3, "polyphony": -4.6, "pop": -0.6, "pop-ballad": 1.9, "post-punk": -4.1, "post-rock": -3.2, "prog-rock": -3.5, "psychedelic-rock": -3.2, "psytrance": -2.6, "punk": -4,
  "qawwali": -0.1, "rage": -7.8, "ragtime": -0.7, "rai": -3.3, "ranchera": -3.2, "rebetiko": 1.7, "reel": 1.7, "reggae": -2.6, "reggaeton": -2.9, "renaissance": -2.8,
  "rnb": -2.2, "rock": -2.2, "rock-and-roll": -3.1, "romanian": -4.8, "rumba": 1.8, "rumba-flamenca": 2.6, "russian": 0.1, "sad-rap-drain-gang": -3.3, "salsa": 0.5,
  "samba": -0.8, "sardana": 1.1, "schlager": -4.1, "second-line": -2.2, "sega": -3.7, "sertanejo": 0.5, "shoegaze": -1.4, "sigilkore": -7.7, "ska": 1.7, "smooth-jazz":
  2.1, "soca": -3.1, "solo-piano": -0.4, "son-cubano": -0.8, "soukous": -2.3, "soul": -0.6, "southern-hip-hop": -0.8, "spirituals-and-work-songs": -0.4, "spoken-word":
  3.5, "surf": -5.4, "synth-pop": -2.4, "taarab": -4.7, "taiko": 0.3, "tango": -3, "tarantella": 1.1, "techno": -3.1, "thai": -0.6, "thrash": -4.1, "throat-singing": 0.6,
  "trance": -2.4, "trap": -3.7, "trap~": -4.7, "trip-hop": -7.5, "trova": -0.8, "turkish": -2.8, "uk-garage": -2.2, "vaporwave": -0.9, "vietnamese": -3.3, "waltz": 2.4,
  "west-coast-hip-hop": -1.9, "yodel": -3.4, "yoik": 2.2, "zouk": -0.9,
};
