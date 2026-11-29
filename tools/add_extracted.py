"""One-off: copy curated images from img/extracted/ into img/ and add them to img/images_index.json.
Re-runnable (replaces previous extracted entries)."""
import json, shutil, os
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
E = 'img/extracted/'
M = [  # (source file, chapter, lesson index, caption, tags)
 ('Circulatory sy_p1_1', 'sci6-ch1', 1, 'Heart with arrows showing blood to and from the lungs and body', ['heart', 'blood flow', 'lungs', 'oxygen', 'pump', 'atrium', 'ventricle', 'chambers']),
 ('Term(1)-Circul_5', 'sci6-ch1', 1, 'Heart cut open showing the four chambers and the aorta', ['right atrium', 'left atrium', 'right ventricle', 'left ventricle', 'aorta', 'chambers', 'valve', 'septum']),
 ('Circulatory sy_p2_3', 'sci6-ch1', 2, 'An artery, a vein and a capillary compared', ['artery', 'arteries', 'vein', 'veins', 'capillary', 'capillaries', 'thick wall', 'thin wall', 'valves', 'blood vessel']),
 ('Term(1)-Circul_3', 'sci6-ch1', 2, 'Blood vessels carrying blood around the body', ['blood vessel', 'blood vessels', 'artery', 'vein', 'capillaries', 'network']),
 ('Term(1)-Circul_9', 'sci6-ch1', 2, 'Blood flows from the heart through arteries, capillaries and back by veins', ['artery', 'vein', 'capillaries', 'to heart', 'from heart', 'blood vessel']),
 ('Term(1)-Circul_1', 'sci6-ch1', 3, 'The parts of blood: red cells, white cells and platelets', ['blood cells', 'red blood cells', 'white blood cells', 'platelets', 'plasma', 'blood composition', 'clot']),
 ('Circulatory sy_p3_4', 'sci6-ch1', 3, 'Red blood cells: round, flat cells that carry oxygen', ['red blood cells', 'red blood cell', 'oxygen', 'haemoglobin', 'hemoglobin', 'disc']),
 ('Circulatory sy_p3_5', 'sci6-ch1', 3, 'Different kinds of white blood cells', ['white blood cells', 'white blood cell', 'infection', 'fight', 'germs', 'defend', 'immune']),
 ('Circulatory sy_p3_6', 'sci6-ch1', 3, 'A red blood cell next to a white blood cell under a microscope', ['red blood cell', 'white blood cell', 'microscope']),
 ('Term(1)-Circul_12', 'sci6-ch1', 0, 'Levels of organisation: organism, organ system, organ, tissue, cell', ['organism', 'tissue', 'organisation', 'levels']),
 ('Term(1)-Respir_1', 'sci6-ch2', 0, 'The respiratory system with its labelled parts', ['nasal cavity', 'trachea', 'windpipe', 'lungs', 'bronchi', 'bronchioles', 'alveoli', 'diaphragm', 'respiratory']),
 ('Term(1)-Circul_14', 'sci6-ch2', 0, 'Nose, throat, trachea and lungs labelled', ['nasal cavity', 'nostrils', 'larynx', 'trachea', 'lungs', 'pharynx', 'bronchus']),
 ('Study Notes on_p1_2', 'sci6-ch2', 1, 'What happens to ribs and diaphragm when breathing in and out', ['breathing in', 'breathing out', 'inhale', 'exhale', 'inhalation', 'exhalation', 'diaphragm', 'ribs', 'rib cage', 'chest']),
 ('Term(1)-Respir_3', 'sci6-ch2', 1, 'Breathing in (inspiration) and breathing out (exhalation)', ['inspiration', 'inhalation', 'exhalation', 'expiration', 'breathing in', 'breathing out', 'diaphragm', 'lungs']),
 ('Term(1)-Respir_4', 'sci6-ch2', 2, 'Exercise makes us breathe faster', ['exercise', 'breathing rate', 'faster', 'energy', 'running', 'respiration']),
 ('Term(1)-Respir_8', 'sci6-ch2', 3, 'The human skeleton with main bones and joints', ['skeleton', 'skull', 'ribs', 'sternum', 'femur', 'humerus', 'pelvis', 'vertebra', 'backbone', 'joint', 'bones']),
 ('Term(1)-Respir_7', 'sci6-ch2', 3, 'Inside a joint: cartilage, synovial fluid and ligament', ['joint', 'cartilage', 'synovial', 'ligament', 'bone', 'knee']),
 ('Term(1)-Respir_9', 'sci6-ch2', 3, 'Biceps and triceps work in pairs to bend and straighten the arm', ['biceps', 'triceps', 'antagonistic', 'muscles', 'contract', 'relax', 'arm', 'tendon', 'pair']),
 ('Term(1)-Circul_13', 'sci6-ch2', 3, 'The muscular system of the human body', ['muscles', 'muscular system', 'muscle', 'movement']),
 ('Term(1)-Circul_11', 'sci6-ch3', 0, 'The digestive system from mouth to anus', ['mouth', 'oesophagus', 'esophagus', 'stomach', 'liver', 'small intestine', 'large intestine', 'rectum', 'anus', 'pancreas', 'digestive', 'alimentary canal', 'appendix']),
 ('Study Notes on_p1_3', 'sci6-ch3', 0, 'The path food takes through the body', ['digestive system', 'oesophagus', 'stomach', 'intestine', 'alimentary canal']),
 ('Term(1)-Human_27', 'sci6-ch4', 0, 'Human life cycle: baby, toddler, child, teenager, adult', ['life cycle', 'baby', 'toddler', 'child', 'teenager', 'adolescent', 'adult', 'stages']),
 ('Term(1)-Human_16', 'sci6-ch4', 0, 'A growth spurt happens during puberty', ['growth spurt', 'grow taller', 'height', 'taller']),
 ('Term(1)-Human_17', 'sci6-ch4', 0, 'Acne (spots) can appear during puberty', ['acne', 'spots', 'pimples', 'oily skin']),
 ('Term(1)-Human_18', 'sci6-ch4', 0, 'Boys start to grow facial hair', ['facial hair', 'beard', 'shaving']),
 ('Term(1)-Human_19', 'sci6-ch4', 0, "A boy's voice becomes deeper", ['voice', 'deeper', 'voice breaks', 'larynx grows']),
 ('Term(1)-Human_26', 'sci6-ch4', 0, "Girls' breasts start to develop", ['breasts', 'breast', 'breast buds']),
 ('Term(1)-Human_28', 'sci6-ch4', 0, 'Hair grows under the arms and in the pubic area', ['armpit', 'underarm', 'pubic hair', 'body hair']),
 ('Term(1)-Human_14', 'sci6-ch4', 1, 'Male and female reproductive systems', ['reproductive system', 'reproductive organs']),
 ('Term(1)-Human_23', 'sci6-ch4', 1, 'Male reproductive system', ['testes', 'testis', 'sperm duct', 'penis', 'scrotum', 'male reproductive', 'urethra']),
 ('Term(1)-Human_2', 'sci6-ch4', 2, 'Female reproductive system', ['ovary', 'ovaries', 'uterus', 'womb', 'oviduct', 'fallopian', 'vagina', 'cervix', 'female reproductive']),
 ('Term(1)-Human_20', 'sci6-ch4', 3, 'Sperm cells swimming to an egg cell', ['fertilisation', 'fertilization', 'sperm', 'egg', 'ovum', 'zygote']),
 ('Term(1)-Human_22', 'sci6-ch4', 3, 'The menstrual cycle', ['menstruation', 'menstrual cycle', 'period', 'cycle', 'uterus lining', '28 days']),
]
idx = json.load(open('img/images_index.json', encoding='utf-8'))
idx = [x for x in idx if not str(x.get('source', '')).startswith('extracted')]
cnt = {}
for src, ch, l, cap, tags in M:
    k = cnt[(ch, l)] = cnt.get((ch, l), 0) + 1
    dst = f'img/{ch}-L{l}-x{k}.webp'
    shutil.copyfile(E + src + '.webp', dst)
    idx.append({'file': dst, 'grade': 6, 'subject': 'science', 'chapter': ch, 'lesson': '', 'caption': cap, 'tags': tags,
                'labels': [], 'good_for': [], 'check': 'none', 'source': 'extracted:' + src})
json.dump(idx, open('img/images_index.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print(len(M), 'added; index size', len(idx))
