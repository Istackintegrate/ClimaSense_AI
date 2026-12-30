import type { Lang } from "../models/types";

export interface SubscribeText {
  title: string;
  intro(place: string): string;
  email: string;
  time: string;
  button: string;
  sending: string;
  sent(email: string): string;
  privacy: string;
  subscribed: string;
  unsubscribed: string;
  badLink: string;
  serverError: string;
  failed: string;
}

export const SUBSCRIBE_TEXT: Record<Lang, SubscribeText> = {
  en: {
    title: "Morning weather by email",
    intro: (place) => `Get ${place}'s weather, heat and dust warnings and today's decisions in your inbox every morning.`,
    email: "Your email",
    time: "Send it at about",
    button: "Subscribe",
    sending: "Sending…",
    sent: (email) => `Check ${email} and tap the link to confirm. Look in Spam if you don't see it.`,
    privacy: "Free. We only use your email for this alert, and every email has a one-tap unsubscribe link.",
    subscribed: "You're subscribed. Your first morning weather email arrives tomorrow.",
    unsubscribed: "You're unsubscribed and your email address has been deleted.",
    badLink: "That link has expired or was already used. Sign up again to get a new one.",
    serverError: "Something went wrong on our side. Try the link again in a few minutes.",
    failed: "We couldn't sign you up just now. Try again in a minute.",
  },
  ha: {
    title: "Yanayin safiya ta imel",
    intro: (place) => `Samu yanayin ${place}, gargaɗin zafi da ƙura, da shawarwarin yau a imel ɗinka kowace safiya.`,
    email: "Imel ɗinka",
    time: "Aika da misalin",
    button: "Yi rajista",
    sending: "Ana aikawa…",
    sent: (email) => `Duba ${email} ka danna hanyar don tabbatarwa. Duba Spam idan ba ka gani ba.`,
    privacy: "Kyauta ne. Muna amfani da imel ɗinka don wannan sanarwa kawai, kuma kowane imel yana da hanyar cire rajista.",
    subscribed: "An yi maka rajista. Imel na farko na yanayin safiya zai zo gobe.",
    unsubscribed: "An cire rajistarka kuma an goge adireshin imel ɗinka.",
    badLink: "Wannan hanyar ta ƙare ko an riga an yi amfani da ita. Sake yin rajista don samun sabuwa.",
    serverError: "Wani abu ya faru a ɓangarenmu. Sake gwada hanyar bayan 'yan mintuna.",
    failed: "Ba mu iya yi maka rajista yanzu ba. Sake gwadawa bayan minti ɗaya.",
  },
  fr: {
    title: "La météo du matin par e-mail",
    intro: (place) => `Recevez chaque matin la météo de ${place}, les alertes chaleur et poussière et les décisions du jour.`,
    email: "Votre e-mail",
    time: "Envoyer vers",
    button: "S'abonner",
    sending: "Envoi…",
    sent: (email) => `Consultez ${email} et touchez le lien pour confirmer. Regardez dans les spams si vous ne le voyez pas.`,
    privacy: "Gratuit. Votre e-mail sert uniquement à cette alerte, et chaque e-mail a un lien de désabonnement en un geste.",
    subscribed: "Vous êtes abonné. Votre premier e-mail météo arrive demain matin.",
    unsubscribed: "Vous êtes désabonné et votre adresse e-mail a été supprimée.",
    badLink: "Ce lien a expiré ou a déjà servi. Inscrivez-vous à nouveau pour en recevoir un nouveau.",
    serverError: "Un problème est survenu de notre côté. Réessayez le lien dans quelques minutes.",
    failed: "Inscription impossible pour le moment. Réessayez dans une minute.",
  },
};
