// Famous coffee regions. Texts are [English, French, German]; altitudes are typical ranges.
type Row = readonly [string, string, string];
export interface Origin { id: string; lon: number; lat: number; kind: 'arabica' | 'robusta' | 'both'; alt: [number, number]; country: Row; region: string; taste: Row; note: Row }

/** Latitudes of the coffee belt, roughly. */
export const BELT = [-25, 25] as const;

export const ORIGINS: Origin[] = [
  { id: 'ethiopia', lon: 38.2, lat: 6.2, kind: 'arabica', alt: [1700, 2200], country: ['Ethiopia', 'Éthiopie', 'Äthiopien'], region: 'Yirgacheffe',
    taste: ['Jasmine, lemon, black tea', 'Jasmin, citron, thé noir', 'Jasmin, Zitrone, Schwarztee'], note: ['The home of arabica, which still grows wild in the forests of the south-west.', 'Le berceau de l’arabica, qui pousse encore à l’état sauvage dans les forêts du sud-ouest.', 'Die Heimat des Arabica, der in den Wäldern im Südwesten noch wild wächst.'] },
  { id: 'kenya', lon: 37, lat: -0.4, kind: 'arabica', alt: [1600, 2000], country: ['Kenya', 'Kenya', 'Kenia'], region: 'Nyeri',
    taste: ['Blackcurrant, bright acidity', 'Cassis, acidité vive', 'Schwarze Johannisbeere, lebendige Säure'], note: ['Grown on the slopes around Mount Kenya, in deep red volcanic soil.', 'Cultivé sur les pentes autour du mont Kenya, dans une terre volcanique rouge et profonde.', 'Wächst an den Hängen rund um den Mount Kenya auf tiefroter Vulkanerde.'] },
  { id: 'yemen', lon: 43.7, lat: 15.2, kind: 'arabica', alt: [1500, 2400], country: ['Yemen', 'Yémen', 'Jemen'], region: 'Haraz',
    taste: ['Dried fruit, wine, spice', 'Fruits secs, vin, épices', 'Trockenfrüchte, Wein, Gewürze'], note: ['The first large coffee trade left from the port of Mocha, which gave mocha its name.', 'Le premier grand commerce du café partait du port de Moka, d’où le nom du moka.', 'Der erste große Kaffeehandel lief über den Hafen Mokka, daher der Name Mokka.'] },
  { id: 'india', lon: 75.7, lat: 13.3, kind: 'both', alt: [1000, 1500], country: ['India', 'Inde', 'Indien'], region: 'Chikmagalur',
    taste: ['Spice, cocoa, low acidity', 'Épices, cacao, peu d’acidité', 'Gewürze, Kakao, wenig Säure'], note: ['Grown in the shade of taller trees. Its robusta is popular in espresso blends.', 'Cultivé à l’ombre de grands arbres. Son robusta est apprécié dans les mélanges espresso.', 'Wächst im Schatten hoher Bäume. Der Robusta von hier ist in Espressomischungen beliebt.'] },
  { id: 'vietnam', lon: 108.1, lat: 12.7, kind: 'robusta', alt: [500, 800], country: ['Vietnam', 'Vietnam', 'Vietnam'], region: 'Đắk Lắk',
    taste: ['Dark chocolate, earthy, strong', 'Chocolat noir, terreux, corsé', 'Dunkle Schokolade, erdig, kräftig'], note: ['The largest robusta producer, and second overall behind Brazil.', 'Le premier producteur de robusta, et le deuxième tous cafés confondus derrière le Brésil.', 'Der größte Robusta-Produzent und insgesamt die Nummer zwei hinter Brasilien.'] },
  { id: 'sumatra', lon: 98.8, lat: 2.6, kind: 'arabica', alt: [1100, 1600], country: ['Indonesia', 'Indonésie', 'Indonesien'], region: 'Sumatra',
    taste: ['Cedar, herbs, heavy body', 'Cèdre, herbes, beaucoup de corps', 'Zeder, Kräuter, schwerer Körper'], note: ['The beans are hulled while still damp, which gives the earthy taste.', 'Les grains sont décortiqués encore humides, d’où le goût terreux.', 'Die Bohnen werden noch feucht geschält, daher der erdige Geschmack.'] },
  { id: 'brazil', lon: -46, lat: -20, kind: 'arabica', alt: [800, 1300], country: ['Brazil', 'Brésil', 'Brasilien'], region: 'Minas Gerais',
    taste: ['Nuts, chocolate, mild', 'Noix, chocolat, doux', 'Nüsse, Schokolade, mild'], note: ['Brazil grows about a third of the world’s coffee. It is the base of many espresso blends.', 'Le Brésil produit environ un tiers du café mondial. C’est la base de nombreux mélanges espresso.', 'Brasilien erntet etwa ein Drittel des Kaffees der Welt. Er ist die Basis vieler Espressomischungen.'] },
  { id: 'colombia', lon: -75.6, lat: 2.4, kind: 'arabica', alt: [1200, 2000], country: ['Colombia', 'Colombie', 'Kolumbien'], region: 'Huila',
    taste: ['Caramel, red fruit, balanced', 'Caramel, fruits rouges, équilibré', 'Karamell, rote Früchte, ausgewogen'], note: ['Steep Andean slopes, so nearly everything is picked by hand.', 'Sur les pentes raides des Andes, presque tout est cueilli à la main.', 'An den steilen Hängen der Anden wird fast alles von Hand gepflückt.'] },
  { id: 'guatemala', lon: -90.7, lat: 14.6, kind: 'arabica', alt: [1500, 1700], country: ['Guatemala', 'Guatemala', 'Guatemala'], region: 'Antigua',
    taste: ['Cocoa, spice, gentle smoke', 'Cacao, épices, légère fumée', 'Kakao, Gewürze, feiner Rauch'], note: ['A high valley between three volcanoes, with warm days and cold nights.', 'Une haute vallée entre trois volcans, aux journées chaudes et aux nuits froides.', 'Ein Hochtal zwischen drei Vulkanen mit warmen Tagen und kalten Nächten.'] },
  { id: 'costarica', lon: -84, lat: 9.7, kind: 'arabica', alt: [1200, 1900], country: ['Costa Rica', 'Costa Rica', 'Costa Rica'], region: 'Tarrazú',
    taste: ['Citrus, honey, clean', 'Agrumes, miel, net', 'Zitrus, Honig, klar'], note: ['Known for honey processing: the beans dry with some fruit pulp still on them.', 'Connu pour le procédé « honey » : les grains sèchent avec un peu de pulpe.', 'Bekannt für das Honey-Verfahren: Die Bohnen trocknen mit etwas Fruchtfleisch.'] },
  { id: 'jamaica', lon: -76.6, lat: 18.1, kind: 'arabica', alt: [900, 1700], country: ['Jamaica', 'Jamaïque', 'Jamaika'], region: 'Blue Mountains',
    taste: ['Mild, sweet, hardly bitter', 'Doux, sucré, à peine amer', 'Mild, süß, kaum bitter'], note: ['A tiny harvest from misty mountains, and one of the most expensive coffees.', 'Une toute petite récolte de montagnes brumeuses, et l’un des cafés les plus chers.', 'Eine winzige Ernte aus nebligen Bergen und einer der teuersten Kaffees.'] },
  { id: 'hawaii', lon: -155.9, lat: 19.6, kind: 'arabica', alt: [150, 900], country: ['Hawaii', 'Hawaï', 'Hawaii'], region: 'Kona',
    taste: ['Nuts, brown sugar, soft', 'Noix, sucre brun, velouté', 'Nüsse, brauner Zucker, weich'], note: ['Grows unusually low, because afternoon clouds shade the volcano’s slopes.', 'Pousse étonnamment bas, car les nuages de l’après-midi ombragent les pentes du volcan.', 'Wächst ungewöhnlich tief, weil Nachmittagswolken die Vulkanhänge beschatten.'] },
];
