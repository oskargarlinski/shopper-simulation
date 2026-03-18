import { CATEGORY_TREE } from '../data/categoryTree.js'
import { ZONE } from '../constants/store.js'
import { formatLocation } from './locationUtils.js'

const BRANDS = {
    'Sliced Bread': ['Warburtons', 'Hovis', 'Kingsmill', "Sainsbury's"],
    'Rolls & Baps': ['Warburtons', 'Hovis', "Sainsbury's"],
    'Cakes & Pastries': ['Mr Kipling', "Sainsbury's", 'Greggs'],
    'Crackers': ["Jacob's", 'Ryvita', "Sainsbury's"],
    'Canned Soup': ['Heinz', 'Baxters', "Sainsbury's", 'Covent Garden'],
    'Canned Fish': ['John West', 'Princes', "Sainsbury's"],
    'Canned Meat': ['Princes', "Sainsbury's"],
    'Canned Veg': ['Heinz', 'Branston', "Sainsbury's"],
    'Canned Fruit': ['Del Monte', "Sainsbury's"],
    'Hot Cereals': ['Quaker', "Sainsbury's", "Scott's"],
    'Cold Cereals': ["Kellogg's", 'Nestlé', "Sainsbury's"],
    'Muesli': ['Jordans', "Sainsbury's", 'Alpen'],
    'Dry Pasta': ['Barilla', 'De Cecco', "Sainsbury's"],
    'Rice': ['Tilda', "Uncle Ben's", "Sainsbury's"],
    'Grains & Pulses': ["Sainsbury's", 'Merchant Gourmet'],
    'Noodles': ['Amoy', 'Blue Dragon', "Sainsbury's"],
    'Jar Sauces': ['Dolmio', 'Loyd Grossman', "Sainsbury's", 'Pataks'],
    'Condiments': ['Heinz', "Hellmann's", "Sainsbury's"],
    'Vinegars & Oils': ['Bertolli', "Sainsbury's", 'Filippo Berio'],
    'Stocks & Gravies': ['Oxo', 'Knorr', "Sainsbury's"],
    'Crisps': ['Walkers', 'Tyrells', "Sainsbury's", 'Kettle'],
    'Biscuits': ["McVitie's", "Fox's", "Sainsbury's"],
    'Chocolate': ['Cadbury', 'Galaxy', "Sainsbury's", 'Lindt'],
    'Sweets': ['Haribo', 'Maynards', "Sainsbury's"],
    'Nuts & Seeds': ['KP', "Sainsbury's", 'Whitworths'],
    'Soft Drinks': ['Coca-Cola', 'Pepsi', "Sainsbury's"],
    'Juice': ['Tropicana', 'Innocent', "Sainsbury's"],
    'Water': ['Evian', 'Highland Spring', "Sainsbury's"],
    'Hot Drinks': ['Nescafé', 'Taylors', "Sainsbury's", 'Tetley'],
    'Alcohol': ['Heineken', "Sainsbury's", 'Budweiser'],
    'Pain Relief': ['Nurofen', "Sainsbury's", 'Panadol'],
    'Cold & Flu': ['Lemsip', "Sainsbury's", 'Beechams'],
    'Vitamins': ['Seven Seas', "Sainsbury's", 'Centrum'],
    'First Aid': ['Elastoplast', "Sainsbury's"],
    'Shampoo': ['Head & Shoulders', 'Pantene', "Sainsbury's", 'Dove'],
    'Shower Gel': ['Dove', 'Radox', "Sainsbury's", 'Lynx'],
    'Deodorant': ['Sure', 'Dove', "Sainsbury's", 'Lynx'],
    'Oral Care': ['Colgate', 'Sensodyne', "Sainsbury's", 'Oral-B'],
    'Skincare': ['Nivea', 'Simple', "Sainsbury's"],
    'Feminine Care': ['Always', 'Tampax', "Sainsbury's"],
    'Cleaning': ['Flash', 'Dettol', "Sainsbury's", 'Fairy'],
    'Laundry': ['Persil', 'Ariel', "Sainsbury's", 'Bold'],
    'Paper Goods': ['Andrex', "Sainsbury's", 'Cushelle'],
    'Bin Bags': ["Sainsbury's", 'Brabantia'],
    'Foils & Wraps': ["Sainsbury's", 'Bacofoil'],
    'Nappies': ['Pampers', 'Huggies', "Sainsbury's"],
    'Baby Food': ["Ella's Kitchen", 'Heinz', 'Cow & Gate'],
    'Baby Toiletries': ["Johnson's", "Sainsbury's", 'WaterWipes'],
    'Free Range': ['Clarence Court', "Sainsbury's", 'Happy Egg'],
    'Organic': ["Sainsbury's Organic", 'Duchy Organic'],
    'Specialty': ['Clarence Court', "Sainsbury's"],
    'Flour': ['Allinson', "Sainsbury's", 'Doves Farm'],
    'Sugar': ['Silver Spoon', "Sainsbury's"],
    'Baking Aids': ['Dr Oetker', "Sainsbury's"],
    'Dried Fruit': ["Sainsbury's", 'Whitworths'],
    'Asian': ['Blue Dragon', 'Amoy', "Sainsbury's"],
    'Mexican': ['Old El Paso', "Sainsbury's"],
    'Indian': ["Sainsbury's", "Patak's"],
    'Dog Food': ['Pedigree', 'Bakers', "Sainsbury's"],
    'Cat Food': ['Whiskas', 'Felix', "Sainsbury's"],
    'Pet Accessories': ["Sainsbury's", 'Dreamies'],
    'Chicken': ["Sainsbury's", 'Taste the Difference', 'Free Range'],
    'Beef': ["Sainsbury's", 'Taste the Difference', 'Organic'],
    'Pork': ["Sainsbury's", 'Taste the Difference'],
    'Lamb': ["Sainsbury's", 'Taste the Difference', 'Organic'],
    'Fish & Seafood': ["Sainsbury's", 'Taste the Difference', 'MSC Certified'],
    'Milk': ['Cravendale', 'Arla', "Sainsbury's", 'Organic Duchy'],
    'Butter': ['Anchor', 'Lurpak', "Sainsbury's"],
    'Yoghurt': ['Activia', 'Müller', "Sainsbury's", 'Yeo Valley'],
    'Cream': ["Sainsbury's", 'Elmlea', 'Yeo Valley'],
    'Hard Cheese': ['Cathedral City', "Sainsbury's", 'Davidstow'],
    'Soft Cheese': ['Philadelphia', "Sainsbury's", 'Boursin'],
    'Sliced Cheese': ["Sainsbury's", 'Cathedral City'],
    'Specialty Cheese': ["Sainsbury's", 'Taste the Difference'],
    'Fruit': ["Sainsbury's", 'Taste the Difference', 'Organic'],
    'Vegetables': ["Sainsbury's", 'Organic'],
    'Salad': ["Sainsbury's", 'Florette', 'Little Gem'],
    'Herbs': ["Sainsbury's", 'Waitrose'],
    'Root Veg': ["Sainsbury's", 'Organic'],
    'Fresh Pasta': ['Giovanni Rana', "Sainsbury's", 'Garofalo'],
    'Stir Fry': ['Amoy', 'Blue Dragon', "Sainsbury's"],
    'Fresh Sauces': ['Sacla', "Sainsbury's", 'Belazu'],
    'Cooked Meats': ["Sainsbury's", 'Taste the Difference', 'Heck'],
    'Dips': ["Sainsbury's", 'Sabra', 'Moorish'],
    'Soup': ['Covent Garden', "Sainsbury's", 'Baxters'],
    'Fresh Juice': ['Tropicana', 'Innocent', "Sainsbury's"],
    'Chilled Drinks': ['Yazoo', 'Oasis', "Sainsbury's"],
    'Chilled Ready Meals': ["Sainsbury's", 'Taste the Difference', "Charlie Bigham's"],
    'Meal Kits': ['Old El Paso', "Sainsbury's", 'Cook'],
    'Ready Meals': ["Sainsbury's", 'Taste the Difference', 'Birds Eye'],
    'Pizza': ['Dr Oetker', 'Chicago Town', "Sainsbury's"],
    'Pastry': ["Sainsbury's", 'Jus-Rol'],
    'Frozen Chicken': ["Sainsbury's", 'Birds Eye'],
    'Frozen Fish': ['Birds Eye', "Young's", "Sainsbury's"],
    'Frozen Beef': ["Sainsbury's", 'Birds Eye'],
    'Frozen Veg': ['Birds Eye', "Sainsbury's"],
    'Chips & Potatoes': ['McCain', "Sainsbury's", 'Birds Eye'],
    'Sides': ["Sainsbury's", 'Birds Eye'],
    'Ice Cream': ['Häagen-Dazs', "Ben & Jerry's", "Sainsbury's"],
    'Desserts': ["Sainsbury's", 'Gü'],
    'Bread': ["Sainsbury's", 'Warburtons'],
    'Pastries': ["Sainsbury's", 'Jus-Rol'],
    'Party Food': ["Sainsbury's", 'Birds Eye'],
    'Waffles & Pancakes': ["Kellogg's", "Sainsbury's"],
}

const VARIANT_CHANCE = { ownBrand: 0.8, organic: 0.3, reducedFat: 0.2 }

let _idCounter = 1
function nextId() {
    return `p${String(_idCounter++).padStart(4, '0')}`
}

function makeProduct(name, subcategory, category, zone, location) {
    return {
        id: nextId(),
        name,
        category,
        subcategory,
        zone,
        inStock: Math.random() > 0.08,
        location: { ...location },
        locationCode: formatLocation(location),
        substitutes: [],
        quantity: Math.floor(Math.random() * 5) + 1,
    }
}

function expandProducts(seedName, subcategory, category, zone, location) {
    const brands = BRANDS[subcategory] || ["Sainsbury's"]
    const products = []

    for (const brand of brands) {
        products.push(makeProduct(`${brand} ${seedName}`, subcategory, category, zone, location))

        if (brand !== "Sainsbury's" && Math.random() < VARIANT_CHANCE.ownBrand) {
            products.push(makeProduct(`Sainsbury's ${seedName}`, subcategory, category, zone, location))
        }
        if (Math.random() < VARIANT_CHANCE.organic) {
            products.push(makeProduct(`${brand} Organic ${seedName}`, subcategory, category, zone, location))
        }
        if (Math.random() < VARIANT_CHANCE.reducedFat) {
            products.push(makeProduct(`${brand} Reduced Fat ${seedName}`, subcategory, category, zone, location))
        }
    }

    return products
}

function buildAisleAssignments(store) {
    const assignments = { AMBIENT: [], CHILLED: [], FROZEN: [] }

    for (const aisle of store.aisles) {
        if (aisle.type === 'STANDARD') assignments.AMBIENT.push(aisle)
        else if (aisle.type === 'CHILLED') assignments.CHILLED.push(aisle)
        else if (aisle.type === 'FROZEN') assignments.FROZEN.push(aisle)
        else if (aisle.type === 'MIXED') {
            assignments.AMBIENT.push(aisle)
            assignments.CHILLED.push(aisle)
        }
    }

    return assignments
}

export function generateProducts(store) {
    // Reset id counter for consistent generation
    _idCounter = 1

    const productDB = new Map()
    const substituteMap = new Map()
    const allProducts = []

    const assignments = buildAisleAssignments(store)

    for (const [zone, categories] of Object.entries(CATEGORY_TREE)) {
        const aislesForZone = assignments[zone] || []
        if (aislesForZone.length === 0) continue

        const categoryList = Object.entries(categories)
        const aislesPerCategory = Math.ceil(aislesForZone.length / categoryList.length)

        categoryList.forEach(([category, subcategories], categoryIdx) => {
            const startAisle = categoryIdx * aislesPerCategory
            const endAisle = Math.min(startAisle + aislesPerCategory, aislesForZone.length)
            const categoryAisles = aislesForZone.slice(startAisle, endAisle)
            const subcategoryList = Object.entries(subcategories)

            subcategoryList.forEach(([subcategory, seedNames], subIdx) => {
                const targetAisle = categoryAisles[subIdx % categoryAisles.length]
                if (!targetAisle) return

                const side = subIdx % 2 === 0 ? 'L' : 'R'
                const bays = targetAisle.sides[side]
                if (!bays || bays.length === 0) return

                seedNames.forEach((seedName, seedIdx) => {
                    // Spread seed names evenly across the full bay length
                    const bayIdx = bays.length === 1 ? 0
                        : Math.round((seedIdx / (seedNames.length - 1 || 1)) * (bays.length - 1))
                    const bay = bays[bayIdx]
                    const level = targetAisle.levels[seedIdx % targetAisle.levels.length]
                    if (!bay || !level) return

                    if (bay.zone !== ZONE[zone] && targetAisle.type !== 'MIXED') return

                    const location = {
                        aisle: targetAisle.number,
                        side,
                        bay: bay.number,
                        level,
                        position: 1,
                    }

                    const expanded = expandProducts(seedName, subcategory, category, zone, location)

                    expanded.forEach((product) => {
                        product.location.position = bay.levels[level].length + 1
                        product.locationCode = formatLocation(product.location)
                        bay.levels[level].push(product)
                        productDB.set(product.id, product)
                        allProducts.push(product)
                    })
                })
            })
        })
    }

    assignSubstitutes(allProducts, productDB)

    for (const product of allProducts) {
        substituteMap.set(
            product.id,
            product.substitutes
                .map(id => productDB.get(id))
                .filter(Boolean)
                .filter(p => p.inStock)
        )
    }

    return { productDB, substituteMap, allProducts }
}

function assignSubstitutes(allProducts) {
    const bySubcategory = {}
    for (const product of allProducts) {
        if (!bySubcategory[product.subcategory]) bySubcategory[product.subcategory] = []
        bySubcategory[product.subcategory].push(product.id)
    }

    for (const product of allProducts) {
        const siblings = bySubcategory[product.subcategory] || []
        product.substitutes = siblings
            .filter(id => id !== product.id)
            .sort(() => Math.random() - 0.5)
            .slice(0, 5)
    }
}
