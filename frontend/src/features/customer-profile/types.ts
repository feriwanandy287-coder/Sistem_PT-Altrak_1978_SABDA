export interface DecisionMaker {
    name: string;
    position: string;
    hpEmail: string;
    level: string;
}

export interface Equipment {
    brand: string;
    model: string;
    machineSN: string;
    engineModel: string;
    engineSN: string;
    delDate: string;
}

export interface Affiliation {
    name: string;
    address: string;
}

export interface CustomerProfileForm {
    customerName: string;
    billingAddress: string;
    billingCity: string;
    telephone: string;
    fax?: string;
    purchasingEmail?: string;
    financeEmail?: string;
    deliveryAddress?: string;
    deliveryCity?: string;
    npwp?: string;
    wapu?: string;
    otherNatureOfBusiness?: string;
    natureOfBusiness?: string[];
    parentCompany?: string;
    [key: string]: any;
}
