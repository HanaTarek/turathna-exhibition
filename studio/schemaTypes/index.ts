import {localeString, localeText, localeStringList, nameAndText} from './locale'
import {videoUpload} from './videoUpload'
import {craft} from './craft'
import {startup} from './startup'
import {product} from './product'
import {announcement} from './announcement'

export const schemaTypes = [
  // building blocks
  localeString,
  localeText,
  localeStringList,
  nameAndText,
  videoUpload,
  // documents
  craft,
  startup,
  product,
  announcement,
]
